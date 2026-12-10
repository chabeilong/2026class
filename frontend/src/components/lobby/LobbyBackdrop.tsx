/** 大厅背景：仅沿 Y 轴由浅到深，X 轴不产生颜色变化。 */
export function LobbyBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#5a50b4_0%,#312e6b_50%,#121020_100%)]" />
    </div>
  );
}
