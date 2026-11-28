import type { Chat, DataBundle } from "./definitions.ts"

// This function appends a bundle to the latest chat block.
export function addTokenToPrevChats(bundle: DataBundle, prevChats: Chat[]): Chat[] {

    if (prevChats.length == 0) return prevChats;

    // We keep everything before the last chat, unmutated
    const allChatsButLast = prevChats.slice(0, -1);

    // The last chat will change, so we'll need to copy it into newLastChat
    const lastChat = prevChats[prevChats.length - 1];

    const newLastChat: Chat = {
        ...lastChat,
        content: []
    }

    // A "done" tool bundle replaces the "running" one with the same id.
    if (bundle.type == "tool") {

        const runningIndex = lastChat.content.findIndex(
            (existing) => existing.type == "tool" && existing.id == bundle.id
        );

        if (runningIndex != -1) {
            newLastChat.content = lastChat.content.with(runningIndex, bundle);

            return [...allChatsButLast, newLastChat];
        }
    }

    const allBundlesButLast = lastChat.content.slice(0, -1);

    // we need to mutate the last bundle of the last chat, as we'll be changing it
    const lastBundle = lastChat.content.at(-1);

    if (lastBundle === undefined || lastBundle.type != "token" || bundle.type != "token") {

        // copy the stuff from bundle into lastBundle
        newLastChat.content = [...lastChat.content, bundle];

    } else {

        const newLastBundle = { ...lastBundle };

        newLastBundle.content += bundle.content;
        newLastChat.content = [...allBundlesButLast, newLastBundle];
    }

    return [...allChatsButLast, newLastChat];
}
