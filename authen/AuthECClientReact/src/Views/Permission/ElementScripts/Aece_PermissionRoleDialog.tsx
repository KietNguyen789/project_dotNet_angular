import { useId, useState } from "react";
import type { FormEvent } from "react";
import { SalAjxCreateRole } from "~/Controller/Permission/Aecc_Permission";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { getPermissionLabelKey, togglePermission } from "~/Models/Permission/Aecm_Permission";
import type { PermissionName } from "~/Models/Permission/Aecm_Permission";

type PermissionRoleDialogProps = {
  arrPermissions: PermissionName[];
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnCreated: (strRole: string) => void;
};

export function Aece_PermissionRoleDialog({
  arrPermissions,
  hshLocalLabels,
  onClose,
  fncOnCreated,
}: PermissionRoleDialogProps) {
  const strFormId = useId();
  const [strRole, setStrRole] = useState("");
  const [arrChosen, setArrChosen] = useState<PermissionName[]>([]);
  const [bolBusy, setBolBusy] = useState(false);
  const [strError, setStrError] = useState("");

  async function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    setBolBusy(true);
    setStrError("");
    try {
      await SalAjxCreateRole(strRole.trim(), arrChosen);
      fncOnCreated(strRole.trim());
    } catch (ex) {
      setStrError(ex instanceof Error ? ex.message : String(ex));
      setBolBusy(false);
    }
  }

  return (
    <AecDialog
      bolOpen
      strTitle={hshLocalLabels.RTXT_ROLE_ADD}
      onClose={onClose}
      objFooter={
        <>
          <AecButton strVariant="secondary" onClick={onClose} disabled={bolBusy}>
            {hshLocalLabels.RTXT_ROLE_CANCEL}
          </AecButton>
          <AecButton
            type="submit"
            form={strFormId}
            bolLoading={bolBusy}
            disabled={strRole.trim().length < 2}
          >
            {hshLocalLabels.RTXT_ROLE_CREATE}
          </AecButton>
        </>
      }
    >
      <form id={strFormId} className="permission-role" onSubmit={handleSubmit}>
        {strError ? (
          <p className="page__message page__message--error" role="alert">
            {strError}
          </p>
        ) : null}
        <AecInput
          strLabel={hshLocalLabels.RTXT_ROLE_NAME}
          maxLength={30}
          value={strRole}
          onChange={(objEvent) => setStrRole(objEvent.target.value)}
        />
        <fieldset>
          <legend>{hshLocalLabels.RTXT_PERMISSION_COLUMN}</legend>
          {arrPermissions.map((strPermission) => (
            <label key={strPermission}>
              <input
                type="checkbox"
                checked={arrChosen.includes(strPermission)}
                onChange={() => setArrChosen(togglePermission(arrChosen, strPermission))}
              />
              {hshLocalLabels[getPermissionLabelKey(strPermission)]}
            </label>
          ))}
        </fieldset>
      </form>
    </AecDialog>
  );
}
