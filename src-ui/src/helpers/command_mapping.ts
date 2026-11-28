import type { ToolStatus } from "./definitions";

// [while running, once done]
const TOOL_LABELS: Record<string, [string, string]> = {
    run_command: ["Running command", "Ran Command"],
    search_web: ["Researching", "Researched"],
    view_url: ["Reading page", "Read Page"],
    thought: ["Thinking", "Thought"],
};

export function map_name(name: string, status: ToolStatus = "done"): string {

    const labels = TOOL_LABELS[name];

    if (!labels) return name;

    return status == "running" ? labels[0] : labels[1];
}
