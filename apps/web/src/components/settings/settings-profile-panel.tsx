"use client";

import { SettingsPasswordCard } from "@/components/settings/settings-password-card";
import { SettingsPersonalCard } from "@/components/settings/settings-personal-card";
import {
  SettingsPartnerCard,
  type PartnerInviteInfo,
  type PartnerInviteStatus,
} from "@/components/settings/settings-partner-card";

type Props = {
  name: string;
  email: string;
  weddingDate: string;
  partnerStatus: PartnerInviteStatus;
  partner: PartnerInviteInfo | null;
  inviteBusy?: boolean;
  passwordBusy?: boolean;
  hasPassword?: boolean;
  onNameChange: (value: string) => void;
  onNameBlur: () => void;
  onWeddingDateChange: (value: string) => void;
  onWeddingDateBlur: () => void;
  onPasswordSubmit: (input: {
    currentPassword?: string;
    newPassword: string;
  }) => Promise<void> | void;
  onCopyInvite: (input: {
    name: string;
    email: string;
  }) => Promise<void> | void;
  onRemovePartner: () => Promise<void> | void;
  onPartnerNameSave?: (name: string) => Promise<boolean> | boolean;
};

export function SettingsProfilePanel({
  name,
  email,
  weddingDate,
  partnerStatus,
  partner,
  inviteBusy = false,
  passwordBusy = false,
  hasPassword = true,
  onNameChange,
  onNameBlur,
  onWeddingDateChange,
  onWeddingDateBlur,
  onPasswordSubmit,
  onCopyInvite,
  onRemovePartner,
  onPartnerNameSave,
}: Props) {
  return (
    <div className="cabinet-settings-main">
      <header className="cabinet-settings-head">
        <h2 className="cabinet-settings-head-title">Профіль</h2>
        <p className="cabinet-settings-head-text">
          Особисті дані, безпека та спільний доступ до весілля.
        </p>
      </header>

      <SettingsPersonalCard
        name={name}
        email={email}
        weddingDate={weddingDate}
        onNameChange={onNameChange}
        onNameBlur={onNameBlur}
        onWeddingDateChange={onWeddingDateChange}
        onWeddingDateBlur={onWeddingDateBlur}
      />

      <SettingsPasswordCard
        busy={passwordBusy}
        hasPassword={hasPassword}
        onSubmit={onPasswordSubmit}
      />

      <SettingsPartnerCard
        status={partnerStatus}
        partner={partner}
        busy={inviteBusy}
        onCopyInvite={onCopyInvite}
        onRemove={onRemovePartner}
        onNameSave={onPartnerNameSave}
      />
    </div>
  );
}
