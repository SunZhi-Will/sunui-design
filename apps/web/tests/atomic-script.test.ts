// lib/redis.ts 的 Lua 腳本對「真的 Redis」跑一次（其他測試用的是照著寫的替身）。
// 預設略過，不下載也不連任何東西。要跑時先自己開一個拋棄式的本機 Redis 容器，再指定容器名稱：
//   docker run -d --rm --name sunui-lua-test redis:7-alpine
//   SUNUI_TEST_REDIS_CONTAINER=sunui-lua-test npm test -w @sunui-design/web
//   docker stop sunui-lua-test

import { execFileSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";

import { atomicCommand, type Guard, type RedisCommand } from "../lib/redis.ts";

const container = process.env.SUNUI_TEST_REDIS_CONTAINER;
const cli = (...args: string[]) => execFileSync("docker", ["exec", container!, "redis-cli", ...args], { encoding: "utf8" }).trim();
const run = (guards: Guard[], commands: RedisCommand[]) => cli(...atomicCommand(guards, commands).map(String));

test("atomic script on a real Redis", { skip: container ? false : "SUNUI_TEST_REDIS_CONTAINER is not set" }, () => {
  cli("DEL", "t:lock", "t:order", "t:count", "t:zset");
  cli("SET", "t:lock", "mine");
  cli("HSET", "t:order", "status", "pending");
  const guards: Guard[] = [
    { read: ["GET", "t:lock"], expected: "mine" },
    { read: ["HGET", "t:order", "status"], expected: "pending" },
    { read: ["HGET", "t:order", "paidAt"], expected: "" },
    { read: ["GET", "t:missing"], expected: "" },
  ];
  const commands: RedisCommand[] = [
    ["INCR", "t:count"],
    ["HSET", "t:order", "status", "paid", "paidAt", "2026-12-24T00:00:00.000Z", "note", "中文 and spaces"],
    ["ZADD", "t:zset", Date.now(), "member"],
    ["SET", "t:lock", "done"],
  ];
  assert.equal(run([{ read: ["GET", "t:lock"], expected: "other" }], commands), "1");
  assert.equal(cli("GET", "t:count"), "");
  assert.equal(run(guards, commands), "0");
  assert.equal(cli("GET", "t:count"), "1");
  assert.equal(cli("HGET", "t:order", "note"), "中文 and spaces");
  assert.equal(cli("GET", "t:lock"), "done");
  assert.equal(run(guards, commands), "1");
  assert.equal(run([{ read: ["HGET", "t:order", "paidAt"], expected: "" }], commands), "1");
  assert.equal(cli("GET", "t:count"), "1");
});
