import styles from "./hunt-loading.module.css";

export function HuntLoading() {
  return (
    <div className={styles.loading} role="status">
      <div className={styles.cone} aria-hidden="true" />
      <strong>Getting ready…</strong>
    </div>
  );
}
