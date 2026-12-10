"use client";

import { useRef, useState } from "react";
import { IconEdit } from "@/components/icon-edit";
import { IconTrash } from "@/components/icon-trash";
import { uploadFile } from "@/lib/client-api";
import { getErrorMessage, toast } from "@/lib/toast";

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
};

/** Фото блоку: клік по фото міняє його, «Змінити» і кошик — маленькі кнопки на самому фото. */
/* eslint-disable @next/next/no-img-element */
export function WebsiteImageField({ label, value, onChange, hint }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function onFile(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadFile(file);
      onChange(res.url);
    } catch (err) {
      toast.error("Не вдалось завантажити", getErrorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const pick = () => inputRef.current?.click();

  return (
    <div className="we-blocks__photo">
      <p className="we-blocks__photo-label">{label}</p>
      {hint ? <p className="we-blocks__photo-hint">{hint}</p> : null}
      {value ? (
        <div className="we-photo">
          <button
            type="button"
            className="we-photo__pick"
            aria-label={`Змінити: ${label}`}
            disabled={uploading}
            onClick={pick}
          >
            <img src={value} alt="" className="we-photo__img" />
          </button>
          <div className="we-photo__actions">
            <button
              type="button"
              className="we-photo__chip"
              disabled={uploading}
              onClick={pick}
            >
              <IconEdit size={13} />
              Змінити
            </button>
            <button
              type="button"
              className="we-photo__trash"
              aria-label={`Прибрати: ${label}`}
              disabled={uploading}
              onClick={() => onChange("")}
            >
              <IconTrash size={14} />
            </button>
          </div>
          {uploading ? <UploadingOverlay /> : null}
        </div>
      ) : (
        <button
          type="button"
          className="we-photo we-photo--empty"
          disabled={uploading}
          onClick={pick}
        >
          {uploading ? <UploadingOverlay /> : "+ Додати фото"}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="we-blocks__photo-input"
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
    </div>
  );
}

function UploadingOverlay() {
  return (
    <span className="we-photo__uploading" role="status">
      <span className="we-photo__spinner" aria-hidden />
      Стискаємо й завантажуємо…
    </span>
  );
}
