import styles from './chatresponse.module.css'
import CommandItem from './microComponents/commandItem';
import ThoughtItem from './microComponents/thoughtItem';
import EventItem from './microComponents/eventItem';
import { PlainText, ProcessedMarkdown } from './microComponents/markdown';
import askeriskLogo from './assets/AskeriskSmall.svg'
import type { DataBundle, ToolBundle } from '../helpers/definitions';

interface ChatItemProps {
    bundles: DataBundle[];
    role: "user" | "assistant";
    show_loading_animation: boolean;
    // blur-in on appearing; off when flipping back to an answer already seen
    animate?: boolean;
}

// a run of tool bundles that sit next to each other, or a single other bundle
type BundleGroup = { kind: "tools", tools: ToolBundle[] } | { kind: "single", bundle: DataBundle };

export function ChatItem({ bundles, role, show_loading_animation, animate = true }: ChatItemProps) {

    const roleCSS = role == "user" ? styles.userRole : styles.assistantRole;

    return <div className={`${styles.chatResponse} ${roleCSS} ${animate ? '' : styles.noAnimation}`}>
        {groupBundles(bundles).map((group, index) => {

            if (group.kind == "tools") {
                return <div key={index} className={styles.pillRow}>
                    {group.tools.map((tool, toolIndex) => tool.name == "thought"
                        ? <ThoughtItem key={toolIndex} bundle={tool} />
                        : <CommandItem key={toolIndex} bundle={tool} />
                    )}
                </div>
            }

            const bundle = group.bundle;

            if (bundle.type == "event") {
                return bundle.status == "error" ? <EventItem key={index} bundle={bundle} /> : null;
            }

            if (bundle.type == "token") {
                return role == "user"
                    ? <PlainText key={index} text={bundle.content} />
                    : <ProcessedMarkdown key={index} text={bundle.content} />;
            }

            return null;
        })}

        {show_loading_animation ? <img src={askeriskLogo} className={styles.spinningLogo} /> : ''}
    </div>
}

// Folds consecutive tool bundles into one group so they render as one row.
function groupBundles(bundles: DataBundle[]): BundleGroup[] {

    const groups: BundleGroup[] = [];

    for (const bundle of bundles) {

        const lastGroup = groups.at(-1);

        if (bundle.type != "tool") {
            groups.push({ kind: "single", bundle });
        } else if (lastGroup?.kind == "tools") {
            lastGroup.tools.push(bundle);
        } else {
            groups.push({ kind: "tools", tools: [bundle] });
        }
    }

    return groups;
}
