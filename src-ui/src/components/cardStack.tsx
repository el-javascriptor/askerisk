import { useEffect, useRef, useState } from 'react'
import styles from './cardStack.module.css'
import { ChatItem } from './chatresponse'
import type { Chat } from '../helpers/definitions'

// how many older cards peek out behind the front one
const MAX_GHOSTS = 2;

// how close to the bottom (in px) still counts as "at the bottom"
const STICK_THRESHOLD = 40;

interface CardStackProps {
    chats: Chat[];
    pendingChat: boolean;
}

// a chat plus its position in the full chats list
type IndexedChat = { chat: Chat, index: number };

// Shows one exchange (a prompt and its answer) at a time as a card, with older
// exchanges stacked behind it. Flip with ↑/↓ while the prompt bar is empty, or
// click a card behind to bring it forward.
export function CardStack({ chats, pendingChat }: CardStackProps) {

    const exchanges = groupExchanges(chats);
    const latest = exchanges.length - 1;

    // which exchange is in front; null means "always the latest"
    const [viewIndex, setViewIndex] = useState<number | null>(null);
    const current = viewIndex == null ? latest : Math.min(viewIndex, latest);

    // new answers blur in; answers flipped back to appear at once
    const [animateChats, setAnimateChats] = useState(true);

    const scrollRef = useRef<HTMLDivElement>(null);

    // whether to follow a streaming answer down. Turns off when the user
    // scrolls up to reread, and back on when they reach the bottom again.
    const stickToBottomRef = useRef(true);

    // a new exchange always brings the latest card to the front
    useEffect(() => {
        setViewIndex(null);
        setAnimateChats(true);
    }, [exchanges.length]);

    // a newly shown card starts at its top if it's an older answer,
    // or at its bottom if it's the latest one (which may still be streaming)
    useEffect(() => {
        const scroller = scrollRef.current;

        if (!scroller) return;

        stickToBottomRef.current = current == latest;
        scroller.scrollTop = current == latest ? scroller.scrollHeight : 0;
    }, [current]);

    // every streamed token changes `chats`, so follow it down
    useEffect(() => {
        const scroller = scrollRef.current;

        if (scroller && current == latest && stickToBottomRef.current) {
            scroller.scrollTop = scroller.scrollHeight;
        }
    }, [chats]);

    // ↑/↓ flip through cards, but only while the prompt bar is empty,
    // so they never steal the arrow keys from someone typing
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key != "ArrowUp" && event.key != "ArrowDown") return;

            const focused = document.activeElement as HTMLElement | null;

            if (!focused?.isContentEditable || focused.innerText.trim() != "") return;

            event.preventDefault();
            flipBy(event.key == "ArrowUp" ? -1 : 1);
        }

        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    });

    function flipBy(step: number) {
        const target = Math.max(0, Math.min(latest, current + step));

        setViewIndex(target == latest ? null : target);
        setAnimateChats(false);
    }

    function jumpToLatest() {
        setViewIndex(null);
        setAnimateChats(false);
    }

    function handleScroll() {
        const scroller = scrollRef.current;

        if (!scroller) return;

        const distanceFromBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
        stickToBottomRef.current = distanceFromBottom < STICK_THRESHOLD;
    }

    if (exchanges.length == 0) return null;

    const ghostCount = Math.min(current, MAX_GHOSTS);

    return <div className={styles.stack} style={{ marginTop: `calc(var(--peek) * ${ghostCount})` }}>

        {/* Older cards. Only the strip of each that sticks out above the card in
            front is drawn, so nothing sits behind the translucent front card.
            Hovering one shows a folder tab with its prompt; clicking brings it forward. */}
        {Array.from({ length: ghostCount }, (_, i) => i + 1).reverse().map((depth) =>
            <div
                key={depth}
                className={`${styles.ghost} ${styles[`depth${depth}`]}`}
                onClick={() => flipBy(-depth)}
            >
                <div className={styles.ghostStrip} />
                <div className={styles.folderTab}>
                    <span className={styles.tabText}>{promptPreview(exchanges[current - depth])}</span>
                </div>
            </div>
        )}

        <div key={current} className={styles.card}>
            {current < latest &&
                <button className={styles.latestChip} onClick={jumpToLatest}>
                    {latest - current} newer ↓
                </button>
            }
            <div ref={scrollRef} onScroll={handleScroll} className={`${styles.scroll} ${current < latest ? styles.roomForChip : ''}`}>
                {exchanges[current].map(({ chat, index }) =>
                    <ChatItem
                        bundles={chat.content}
                        key={index}
                        role={chat.role}
                        show_loading_animation={index == chats.length - 1 && pendingChat}
                        animate={animateChats}
                    />
                )}
            </div>
        </div>
    </div>
}

// The text for an older card's folder tab: its prompt, or for a command reply,
// the start of the reply.
function promptPreview(exchange: IndexedChat[]): string {
    const first = exchange[0].chat;
    const token = first.content.find((bundle) => bundle.type == "token");
    const text = token?.type == "token" ? token.content.trim() : "";

    return text || "Command";
}

// Splits the flat chats list into exchanges: each user prompt starts a new one,
// and the assistant chats after it belong to it. A command reply (an assistant
// chat with no prompt before it) gets an exchange of its own.
function groupExchanges(chats: Chat[]): IndexedChat[][] {

    const exchanges: IndexedChat[][] = [];

    chats.forEach((chat, index) => {
        const last = exchanges.at(-1);
        const startsNew = chat.role == "user" || !last || last.at(-1)?.chat.role == "assistant";

        if (startsNew) {
            exchanges.push([{ chat, index }]);
        } else {
            last.push({ chat, index });
        }
    });

    return exchanges;
}
