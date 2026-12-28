import styles from "./hunt-loading.module.css";

export function HuntLoading() {
  return (
    <div className={styles.loading} role="status">
      <div className={styles.cone} aria-hidden="true">
        <i className={styles.waffle} />
        <i className={styles.swirlBase} />
        <i className={styles.swirlMiddle} />
        <i className={styles.swirlTip} />
      </div>
      <strong>Getting ready…</strong>
    </div>
  );
}
