import { BattleView } from "./battle-view";
import { useBattleStore } from "./battle-store";

export default function BattleSandbox() {
  const props = useBattleStore();
  return <BattleView {...props} />;
}
