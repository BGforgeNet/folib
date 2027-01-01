import { get_sfall_args, HOOK_TOHIT, len_array, register_hook_proc, register_hook_proc_spec } from "../src/sfall/index";
import type { SfallList } from "../src/index";

const args: SfallList<unknown> = get_sfall_args();
len_array(args);

function handler(): void {}

register_hook_proc(HOOK_TOHIT, handler);
register_hook_proc(HOOK_TOHIT, 0);
register_hook_proc_spec(HOOK_TOHIT, handler);

// @ts-expect-error Hook handlers are passed as procedure references.
register_hook_proc(HOOK_TOHIT, "handler");
// @ts-expect-error The spec variant does not accept the unregister sentinel.
register_hook_proc_spec(HOOK_TOHIT, 0);
// @ts-expect-error The engine calls hooks without TypeScript arguments.
register_hook_proc(HOOK_TOHIT, (arg: number) => arg);
