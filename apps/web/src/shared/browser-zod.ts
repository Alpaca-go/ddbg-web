import { config } from "zod/v4";

// 主页面首次打开战役时要读入四包的大量小目录。一次性解析使用 Zod 的
// 解释器，省去为数百个 schema 分别编译函数。长档回放 Worker 仍保留 JIT。
// 只改执行方式，所有输入仍通过同一批 schema、转换和自定义校验。
if (typeof document !== "undefined" && !import.meta.env.SSR) config({ jitless: true });

export * from "zod/v4";
export { default } from "zod/v4";
