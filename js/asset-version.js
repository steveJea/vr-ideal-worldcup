// 프로필·미리보기 등 이미지를 바꾸면 이 값만 올린다.
// 예: "20261203", 같은 날 다시 바꾸면 "20261203b".
// 홈·기억력 짝맞추기 HTML의 ?v=__ASSET_V__ 도 Worker가 이 값으로 바꿔 넣는다.
export const ASSET_VERSION = "20261203";

export function withAssetVersion(url) {
  const value = String(url || "");
  if (!value) return value;
  if (/[?&]v=/.test(value)) return value.replace(/([?&])v=[^&]*/, `$1v=${ASSET_VERSION}`);
  return `${value}${value.includes("?") ? "&" : "?"}v=${ASSET_VERSION}`;
}
