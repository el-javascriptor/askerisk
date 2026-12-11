import type { AppEntry, Chat, CommandScope, DataBundle } from "../definitions";
import { fetchApps, openApp } from "../../api";

// /open            -> lists every app you can open, by name
// /open <name>     -> opens it (a unique prefix is enough: /open fire)
// /open <partial>  -> lists the matches when more than one app fits
export function openCommand(args: string[], commandScope: CommandScope): string {

    const query = args.join(" ").trim();

    if (query == "") {
        fetchApps()
            .then((apps) => showReply(commandScope, `Apps you can open (${apps.length}):\n\n${formatNames(apps)}`))
            .catch((e) => showError(commandScope, `Could not list apps: ${e}`));

        return "";
    }

    openApp(query)
        .then((result) => {

            if (result.error) {
                showError(commandScope, `Could not open ${query}: ${result.error}`);
            } else if (result.opened) {
                showReply(commandScope, `Opened **${result.opened.display_name}**.`);
            } else if (result.matches.length == 0) {
                showReply(commandScope, `No app matches "${query}". Type /open on its own to see every app.`);
            } else {
                showReply(commandScope, `"${query}" matches ${result.matches.length} apps:\n\n${formatMatches(result.matches)}`);
            }
        })
        .catch((e) => showError(commandScope, `Could not open ${query}: ${e}`));

    return "";
}

function formatNames(apps: AppEntry[]): string {
    return apps.map((app) => app.name).join(", ");
}

function formatMatches(apps: AppEntry[]): string {
    return apps.map((app) => `- **${app.name}** (${app.display_name})`).join("\n");
}

// Every assistant chat ends with an event bundle; App shows the spinner
// until it sees one, so a command reply needs one too.
function showReply(commandScope: CommandScope, text: string) {
    appendAssistantChat(commandScope, [
        { type: "token", content: text },
        { type: "event", status: "success", content: "done" },
    ]);
}

function showError(commandScope: CommandScope, text: string) {
    appendAssistantChat(commandScope, [
        { type: "event", status: "error", content: text },
    ]);
}

function appendAssistantChat(commandScope: CommandScope, content: DataBundle[]) {
    const chat: Chat = { role: "assistant", content };

    commandScope.setChats((prevChats) => [...prevChats, chat]);
}
