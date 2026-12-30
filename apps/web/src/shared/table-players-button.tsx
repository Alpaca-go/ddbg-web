import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { assignOwner, splitSeats, usePlayers, validPlayers } from "./table-players";
import "./table-players.css";

export function TablePlayersButton({ heroes }: { heroes: readonly string[] }) {
  const { table, apply } = usePlayers();
  const [draft, setDraft] = useState(table);
  const ref = useRef<HTMLDialogElement>(null);
  const players = draft.names.map((s) => s.trim());
  const valid = validPlayers(draft);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="table-players-open"
        aria-label="分配同屏玩家"
        onClick={() => {
          setDraft(table);
          ref.current?.showModal();
        }}
      >
        {table.names.length === 1 ? "同屏玩家" : table.names.length + " 人同屏"}
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <dialog ref={ref} aria-label="分配同屏玩家" className="players-dialog">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (valid) {
                  apply({ ...draft, names: players });
                  ref.current?.close();
                }
              }}
            >
              <header>
                <h2>同屏玩家</h2>
                <button type="button" onClick={() => ref.current?.close()}>
                  取消
                </button>
              </header>
              <p>共用一台设备。英雄换位后仍由原玩家操作，替补接手阵亡英雄的席位。</p>
              <div className="player-count" role="group" aria-label="玩家人数">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    aria-pressed={n === players.length}
                    type="button"
                    onClick={() => {
                      if (n !== players.length) setDraft(splitSeats(n, draft));
                    }}
                  >
                    {n === 1 ? "单人" : n + " 人"}
                  </button>
                ))}
              </div>
              {players.length === 1 ? (
                <p>一个人操作整支队伍，隐藏玩家标签和交接提示。</p>
              ) : (
                <>
                  <div className="player-names">
                    {draft.names.map((name, i) => (
                      <label key={i}>
                        玩家 {i + 1} 昵称
                        <input
                          autoComplete="off"
                          value={name}
                          maxLength={12}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              names: draft.names.map((s, n) => (n === i ? e.target.value : s)),
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <h3>分配英雄</h3>
                  {heroes.map((hero, i) => (
                    <fieldset key={i} className="seat-row">
                      <legend>
                        席 {i + 1} · {hero}
                      </legend>
                      <div>
                        {players.map((name, n) => (
                          <button
                            type="button"
                            key={n}
                            aria-pressed={draft.owners[i] === n}
                            title={name}
                            onClick={() =>
                              setDraft({
                                ...draft,
                                owners: assignOwner(draft, i, n),
                              })
                            }
                          >
                            {name || "玩家 " + (n + 1)}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                  {!valid && <p role="alert">请使用不同的非空昵称，每位玩家至少分配一名英雄。</p>}
                </>
              )}
              <footer>
                <small>当前标签页共用设置，昵称不随战役导出。</small>
                <button type="submit" disabled={!valid}>
                  确认分配
                </button>
              </footer>
            </form>
          </dialog>,
          document.body,
        )}
    </>
  );
}
