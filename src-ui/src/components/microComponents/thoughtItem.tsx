import styles from './thoughtItem.module.css'
import type { ToolBundle } from '../../helpers/definitions';
import { map_name } from '../../helpers/command_mapping';

interface ThoughtItemProps {
    bundle: ToolBundle;
}

function ThoughtItem({ bundle }: ThoughtItemProps) {

    return <div className={styles.thoughtItem}>
        <div className={`${styles.dot} ${bundle.status == "running" ? styles.pulsing : ''}`}></div>
        {map_name(bundle.name, bundle.status)}
    </div>
}

export default ThoughtItem;
