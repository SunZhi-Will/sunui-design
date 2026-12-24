// 記憶體版 Upstash REST：只做訂單入帳用到的指令，另外可以在任何一次請求注入失敗。
// - /pipeline 照順序執行、不是原子操作（和 Upstash 文件一致）；根路徑一次一個指令，EVAL 是原子的。
// - "before"：請求沒有到 Redis；"after"：Redis 已經執行，但回應遺失。

type Value = string | Map<string, string>;
export type Fault = "before" | "after";
export type Call = { commands: string[][]; write: boolean };

const READS = new Set(["GET", "HGET", "HGETALL", "ZREVRANGE", "ZCARD", "LRANGE", "EXISTS"]);

export class FakeUpstash {
  data = new Map<string, Value>();
  expires = new Map<string, number>();
  calls: Call[] = [];
  mails: { to: string[]; subject: string; text: string }[] = [];
  mailFails = false;
  /** 送到 SHOPLINE 的扣款（一律回成功） */
  charges: string[] = [];
  /** 第 n 次 Redis 請求（從 0 起算）要怎麼失敗 */
  faultAt: { index: number; kind: Fault } | null = null;
  /** 每次請求執行前先等這個（用來安排兩個通知的先後） */
  gate: ((call: Call, index: number) => Promise<void> | void) | null = null;
  now = 0;

  install() {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test";
    process.env.RESEND_API_KEY = "test";
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => this.handle(String(input), init)) as typeof fetch;
  }

  resetCalls() {
    this.calls = [];
    this.faultAt = null;
  }

  private async handle(url: string, init?: RequestInit) {
    if (url === "https://api.resend.com/emails") {
      if (this.mailFails) return new Response("{}", { status: 500 });
      this.mails.push(JSON.parse(String(init?.body)));
      return Response.json({ id: "mail" });
    }
    if (url === "https://api-sandbox.shoplinepayments.com/api/v1/trade/payment/create") {
      const { referenceOrderId } = JSON.parse(String(init?.body)) as { referenceOrderId: string };
      this.charges.push(referenceOrderId);
      return Response.json({ tradeOrderId: `T-${referenceOrderId}`, status: "SUCCEEDED" });
    }
    // 測試絕不連外：不是這兩個位址就直接失敗
    if (!url.startsWith("https://redis.test")) throw new Error(`unexpected request: ${url}`);
    const body = JSON.parse(String(init?.body)) as unknown[];
    const piped = url === "https://redis.test/pipeline";
    const commands = (piped ? body : [body]) as (string | number)[][];
    const call: Call = { commands: commands.map((c) => c.map(String)), write: commands.some((c) => !READS.has(String(c[0]))) };
    const index = this.calls.push(call) - 1;
    await this.gate?.(call, index);
    const fault = this.faultAt?.index === index ? this.faultAt.kind : null;
    if (fault === "before") throw new Error("injected: request lost");
    const replies = call.commands.map((c) => {
      try {
        return { result: this.exec(c) };
      } catch (error) {
        return { error: String(error) };
      }
    });
    if (fault === "after") throw new Error("injected: response lost");
    if (piped) return Response.json(replies);
    return Response.json(replies[0], { status: "error" in replies[0] ? 400 : 200 });
  }

  private live(key: string) {
    const until = this.expires.get(key);
    if (until !== undefined && until <= Date.now() + this.now) {
      this.data.delete(key);
      this.expires.delete(key);
    }
    return this.data.get(key);
  }

  str(key: string) {
    const v = this.live(key);
    if (v instanceof Map) throw new Error("WRONGTYPE");
    return v ?? null;
  }

  hash(key: string, create = false) {
    let v = this.live(key);
    if (v === undefined && create) this.data.set(key, (v = new Map()));
    if (typeof v === "string") throw new Error("WRONGTYPE");
    return v ?? new Map<string, string>();
  }

  obj(key: string) {
    return Object.fromEntries(this.hash(key));
  }

  keys(prefix: string) {
    return [...this.data.keys()].filter((k) => k.startsWith(prefix) && this.live(k) !== undefined);
  }

  exec(c: string[]): unknown {
    const [name, key, ...rest] = c;
    switch (name) {
      case "GET":
        return this.str(key);
      case "SET": {
        const [value, ...flags] = rest;
        if (flags.includes("NX") && this.live(key) !== undefined) return null;
        this.data.set(key, value);
        this.expires.delete(key);
        const ex = flags.indexOf("EX");
        if (ex >= 0) this.expires.set(key, Date.now() + this.now + Number(flags[ex + 1]) * 1000);
        return "OK";
      }
      case "DEL": {
        const had = this.live(key) !== undefined;
        this.data.delete(key);
        this.expires.delete(key);
        return had ? 1 : 0;
      }
      case "INCR":
      case "DECR": {
        const n = Number(this.str(key) ?? 0) + (name === "INCR" ? 1 : -1);
        this.data.set(key, String(n));
        return n;
      }
      case "HGET":
        return this.hash(key).get(rest[0]) ?? null;
      case "HGETALL":
        return [...this.hash(key)].flat();
      case "HSET": {
        if (rest.length === 0 || rest.length % 2) throw new Error("ERR wrong number of arguments");
        const h = this.hash(key, true);
        for (let i = 0; i < rest.length; i += 2) h.set(rest[i], rest[i + 1]);
        return rest.length / 2;
      }
      case "HDEL": {
        const h = this.hash(key);
        return rest.filter((f) => h.delete(f)).length;
      }
      case "HINCRBY": {
        const h = this.hash(key, true);
        const n = Number(h.get(rest[0]) ?? 0) + Number(rest[1]);
        h.set(rest[0], String(n));
        return n;
      }
      case "ZADD":
        this.hash(key, true).set(rest[1], rest[0]);
        return 1;
      case "ZREVRANGE": {
        const sorted = [...this.hash(key)].sort((a, b) => Number(b[1]) - Number(a[1])).map(([member]) => member);
        const end = Number(rest[1]);
        return sorted.slice(Number(rest[0]), end < 0 ? undefined : end + 1);
      }
      case "LPUSH":
      case "LTRIM":
        return 1;
      case "EVAL":
        return this.evalAtomic(c);
      default:
        throw new Error(`fake redis: unsupported ${name}`);
    }
  }

  // 照 lib/redis.ts 的 ATOMIC_SCRIPT 逐行對應。真正的 Lua 由 tests/atomic-script.test.ts 對真的 Redis 驗證
  private evalAtomic(c: string[]) {
    const keyCount = Number(c[2]);
    const keys = new Set(c.slice(3, 3 + keyCount));
    const argv = c.slice(3 + keyCount);
    let i = 0;
    const next = () => {
      const n = Number(argv[i]);
      const command = argv.slice(i + 1, i + 1 + n);
      i += n + 1;
      if (!keys.has(command[1])) throw new Error(`undeclared key ${command[1]}`);
      return command;
    };
    const guards = Number(argv[i++]);
    for (let g = 1; g <= guards; g++) {
      const value = this.exec(next());
      if (String(value ?? "") !== argv[i++]) return g;
    }
    while (i < argv.length) this.exec(next());
    return 0;
  }
}
