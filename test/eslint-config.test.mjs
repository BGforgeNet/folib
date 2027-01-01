import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ESLint } from "eslint";
import tsslConfig from "../eslint-config/index.js";

test("the published ESLint config covers TSSL scripts and shared TypeScript modules", async (t) => {
    const cwd = await mkdtemp(join(tmpdir(), "folib-eslint-"));
    t.after(() => rm(cwd, { force: true, recursive: true }));
    await mkdir(join(cwd, "source"));
    await writeFile(join(cwd, "tsconfig.json"), JSON.stringify({
        compilerOptions: { strict: true, target: "ES2024", types: [] },
        include: ["source/*.ts", "source/*.tssl"],
    }));

    const source = `
function combat_is_starting_p_proc() {}
function combat_is_over_p_proc() {}
function is_dropping_p_proc() {}
function push_p_proc() {}
function start() {
    const label = { display_msg: 1 };
    return (label["display_msg"] satisfies number) ? 1 : 0;
}
`;
    const cases = [
        ["valid.tssl", source, []],
        ["procedures.tssl", "function startup() {}", [/startup.*never used/]],
        ["parameter.tssl", "export function show(display_msg: string) { return display_msg; }", [/reserved word/]],
        ["default-parameter.tssl", 'export function show(display_msg = "") { return display_msg; }', [/reserved word/]],
        ["dot-key.tssl", "export const key = { display_msg: 1 }.display_msg;", [/Use \["display_msg"\]/]],
        ["right-shift.tssl", "export function shift(n: number) { return n >> 2; }", [/Right shifts/]],
        ["unsigned-shift.tssl", "export function shift(n: number) { return n >>> 2; }", [/Right shifts/]],
        ["regex.tssl", "export const pattern = /a/;", [/Regular expressions/]],
        ["try.tssl", "export function check() { try { return 1; } catch { return 0; } }", [/try\/catch\/finally/]],
        ["for.tssl", "export function check() { for (let i = 0, n = 2; i < n; i++) {} }", [/one variable/]],
        ["expression.tssl", "export const fn = function () { return 1; };", [/Function expressions/]],
        ["typeof.tssl", "export function check(n: number) { return typeof n; }", [/sfall_typeof/]],
        ["globals.tssl", "export const types = [Symbol, WeakMap, WeakSet];", [/Symbol/, /WeakMap/, /WeakSet/]],
        ["shared.ts", "export function shift(n: number) { return n >> 2; }", [/Right shifts/]],
    ];

    for (const [file, text] of cases) await writeFile(join(cwd, "source", file), text);
    const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: tsslConfig({ tsconfigRootDir: cwd }) });
    for (const [file, , expected] of cases) {
        const [result] = await eslint.lintFiles([join("source", file)]);
        assert.ok(result, file);
        const messages = result.messages.map((message) => message.message);
        assert.equal(messages.length, expected.length, `${file}: ${messages.join(", ")}`);
        for (const [index, pattern] of expected.entries()) assert.match(messages[index], pattern, file);
    }
});
