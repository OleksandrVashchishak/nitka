"use client";

import { useEffect, useRef, useState } from "react";
import { CabinetActionItem } from "@/components/cabinet-context-menu";
import { IconTrash } from "@/components/icon-trash";
import { CabinetFormActions } from "@/components/cabinet-form-actions";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { CabinetOverlay } from "@/components/ui/cabinet-overlay";
import type { SeatTableKind } from "@/lib/seat-layout";
import { isRoundTable, seatInitials as initials } from "@/lib/seating-plan";
import {
  TABLE_ROTATIONS as ROTATIONS,
  addDraftSeat,
  canToggleShape as canToggleKind,
  clearDraftSeats,
  isShapedKind,
  mergeSeatChanges,
  previewNameSide as nameSide,
  previewRadialDir as radialDir,
  previewSeatPosition,
  previewSeatScale,
  previewStage,
  removeDraftSeat,
  rotateDraft,
  toggleDraftShape,
  type SeatTableDraft,
} from "@/lib/seating-table-edit";

export type { SeatTableKind };
export type { SeatTableDraft };

type GuestInfo = {
  key: string;
  name: string;
  color: string;
};

type Props = {
  open: boolean;
  table: SeatTableDraft;
  guests: Map<string, GuestInfo>;
  onClose: () => void;
  onSave: (next: SeatTableDraft) => void;
  onDelete: (id: string) => void;
  onSeatClick?: (tableId: string, seatId: string) => void;
};

function TableShapeSilhouette({ kind }: { kind: SeatTableKind }) {
  if (kind === "t-shape") {
    return (
      <div className="seat-table-modal-shape" aria-hidden>
        <span className="seat-table-modal-shape-top" />
        <span className="seat-table-modal-shape-stem" />
      </div>
    );
  }
  if (kind === "p-shape") {
    return (
      <div className="seat-table-modal-shape" aria-hidden>
        <span className="seat-table-modal-shape-top" />
        <span className="seat-table-modal-shape-leg is-left" />
        <span className="seat-table-modal-shape-leg is-right" />
      </div>
    );
  }
  return null;
}

export function SeatingTableModal({
  open,
  table,
  guests,
  onClose,
  onSave,
  onDelete,
  onSeatClick,
}: Props) {
  const [draft, setDraft] = useState<SeatTableDraft>(table);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const lastTableRef = useRef(table);

  // Чернетку скидаємо лише при відкритті / іншому столі. `table` приходить
  // новим об’єктом на кожен ре-рендер плану — інакше губились крісла й поворот.
  useEffect(() => {
    if (!open) return;
    setDraft(table);
    setConfirmDelete(false);
    lastTableRef.current = table;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, table.id]);

  // Гостя посадили / пересадили ззовні (модалка «Посадити» поверх цієї) —
  // переносимо в чернетку лише змінені місця, решту правок не чіпаємо.
  useEffect(() => {
    const prev = lastTableRef.current;
    lastTableRef.current = table;
    if (prev === table || prev.id !== table.id) return;
    setDraft((d) => mergeSeatChanges(d, prev, table));
  }, [table]);

  const [previewEl, setPreviewEl] = useState<HTMLDivElement | null>(null);
  const [availW, setAvailW] = useState(0);

  useEffect(() => {
    if (!previewEl) return;
    const measure = () => {
      const cs = getComputedStyle(previewEl);
      const pad =
        parseFloat(cs.paddingLeft || "0") + parseFloat(cs.paddingRight || "0");
      // запас під чіпи/імена, що виступають за межі сцени
      setAvailW(Math.max(previewEl.clientWidth - pad - 48, 120));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(previewEl);
    return () => ro.disconnect();
  }, [previewEl]);

  const filled = draft.seats.filter((s) => s.guestKey).length;
  const isRoundVisual = isRoundTable(draft);
  const isShaped = isShapedKind(draft.kind);
  const canToggleShape = canToggleKind(draft.kind);

  function toggleShape() {
    setDraft(toggleDraftShape);
  }

  function addSeat() {
    setDraft(addDraftSeat);
  }

  function removeSeat() {
    setDraft(removeDraftSeat);
  }

  function clearTable() {
    setDraft(clearDraftSeats);
  }

  function rotateBy(deg: number) {
    setDraft((prev) => rotateDraft(prev, deg));
  }

  const seatScale = previewSeatScale(draft.kind, draft.seats.length);

  // Стіл росте під кількість місць (щоб крісла не злипались),
  // а потім уся сцена зменшується під ширину модалки.
  const { width: stageW, height: stageH, grown, fit } = previewStage(draft, availW);

  const shapeLabel = isRoundVisual ? "Зробити довгим" : "Зробити круглим";
  const previewMod = isRoundVisual
    ? " is-round"
    : isShaped
      ? ` is-${draft.kind}`
      : " is-long";

  return (
    <CabinetOverlay
      open={open}
      onClose={onClose}
      title={draft.label}
      variant="modal"
      closeOnEscape={!confirmDelete}
      width={420}
      mobileVariant="sheet"
      panelClassName="seat-table-modal"
      footerClassName="cabinet-modal-actions seat-table-modal-footer"
      footer={
        <CabinetFormActions
          onCancel={onClose}
          saveType="button"
          onSave={() => onSave(draft)}
          cancelClassName="seat-table-modal-cancel"
          saveClassName="seat-table-modal-save"
        />
      }
    >
      <div
        ref={setPreviewEl}
        className={`seat-table-modal-preview${previewMod}`}
        style={fit < 1 ? { minHeight: 0 } : undefined}
      >
        <div
          className="seat-table-modal-stage"
          style={{
            transform: `rotate(${draft.rotation}deg) scale(${fit})`,
            ...(grown ? { width: stageW, height: stageH } : null),
            ...(fit < 1
              ? {
                  flexShrink: 0,
                  margin: `${(-stageH * (1 - fit)) / 2}px ${(-stageW * (1 - fit)) / 2}px`,
                }
              : null),
          }}
        >
          {isShaped ? (
            <TableShapeSilhouette kind={draft.kind} />
          ) : (
            <div
              className="seat-table-modal-body"
              style={{
                ...(isRoundVisual && draft.rotation
                  ? { transform: `rotate(${-draft.rotation}deg)` }
                  : null),
                ...(grown && !isRoundVisual ? { width: "72%" } : null),
              }}
            >
              <span className="seat-table-modal-body-label">{draft.label}</span>
              <span className="seat-table-modal-body-count">
                {filled}/{draft.seats.length}
              </span>
            </div>
          )}

          {draft.seats.map((seat, index) => {
            const guest = seat.guestKey
              ? guests.get(seat.guestKey)
              : undefined;
            const at = previewSeatPosition(
              draft.kind,
              index,
              draft.seats.length,
              draft.shape,
            );
            const pos = { left: `${at.left}%`, top: `${at.top}%` };
            const side = nameSide(
              draft.kind,
              index,
              draft.seats.length,
              draft.shape,
            );
            return (
              <div
                key={seat.id}
                role={onSeatClick ? "button" : undefined}
                onClick={
                  onSeatClick ? () => onSeatClick(draft.id, seat.id) : undefined
                }
                className={`seat-table-modal-seat is-${side}${
                  side === "radial" ? ` is-radial-${radialDir(index, draft.seats.length, draft.rotation)}` : ""
                }${guest ? "" : " is-empty"}`}
                style={{
                  left: pos.left,
                  top: pos.top,
                  ["--seat-rot" as string]: `${-draft.rotation}deg`,
                  ["--seat-scale" as string]: seatScale,
                }}
              >
                <span
                  className="seat-table-modal-chip"
                  style={guest ? { background: guest.color } : undefined}
                >
                  {guest ? initials(guest.name) : ""}
                </span>
                {guest ? (
                  <span className="seat-table-modal-name">{guest.name}</span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="seat-table-modal-actions">
        <div className="seat-table-modal-col">
          {canToggleShape ? (
            <button type="button" onClick={toggleShape}>
              {shapeLabel}
            </button>
          ) : null}
          <button type="button" onClick={addSeat}>
            Додати крісло
          </button>
          {filled < draft.seats.length ? (
            <button type="button" onClick={removeSeat}>
              Забрати крісло
            </button>
          ) : null}
          <button type="button" onClick={clearTable}>
            Очистити стіл
          </button>
          <CabinetActionItem
            danger
            icon={<IconTrash size={16} />}
            onClick={() => setConfirmDelete(true)}
          >
            Видалити стіл
          </CabinetActionItem>
        </div>
        <div className="seat-table-modal-divider" aria-hidden />
        <div className="seat-table-modal-col">
          {ROTATIONS.map((deg) => (
            <button key={deg} type="button" onClick={() => rotateBy(deg)}>
              Повернути на {deg}°
            </button>
          ))}
        </div>
      </div>
      <DeleteConfirmModal
        open={confirmDelete}
        title="Видалити стіл"
        description={`Ви впевнені, що хочете видалити «${draft.label}»? Гості з цього столу стануть нерозсадженими.`}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          onDelete(draft.id);
        }}
      />
    </CabinetOverlay>
  );
}
