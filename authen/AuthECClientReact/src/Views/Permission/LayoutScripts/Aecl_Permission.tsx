import { useMemo, useState } from "react";
import {
  SalAjxGetPermissionMatrix,
  SalAjxSaveRolePermissions,
} from "~/Controller/Permission/Aecc_Permission";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { SalFormatLabel, SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import type { PermissionName } from "~/Models/Permission/Aecm_Permission";
import { STR_PERMISSION_RESOURCE } from "~/Resources/Aecr_Permission";
import { Aece_PermissionMatrix } from "../ElementScripts/Aece_PermissionMatrix";
import { Aece_PermissionRoleDialog } from "../ElementScripts/Aece_PermissionRoleDialog";
import "../Styles/Aecs_Permission.less";

export function Aecl_Permission() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_PERMISSION_RESOURCE), []);
  const { objData, strError, fncReload } = useRequest(SalAjxGetPermissionMatrix);
  const [strNotice, setStrNotice] = useState("");
  const [strSaveError, setStrSaveError] = useState("");
  const [bolRoleOpen, setBolRoleOpen] = useState(false);

  async function handleSave(strRole: string, arrPermissions: PermissionName[]) {
    setStrNotice("");
    setStrSaveError("");
    try {
      await SalAjxSaveRolePermissions(strRole, arrPermissions);
      setStrNotice(SalFormatLabel(hshLocalLabels.RTXT_PERMISSION_SAVED, strRole));
      fncReload();
    } catch (ex) {
      setStrSaveError(ex instanceof Error ? ex.message : String(ex));
    }
  }

  function handleRoleCreated(strRole: string) {
    setBolRoleOpen(false);
    setStrSaveError("");
    setStrNotice(SalFormatLabel(hshLocalLabels.RTXT_ROLE_CREATED, strRole));
    fncReload();
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{hshLocalLabels.RTXT_PERMISSION_TITLE}</h1>
          <p>{hshLocalLabels.RTXT_PERMISSION_DESC}</p>
        </div>
        <div className="page__actions">
          <AecButton onClick={() => setBolRoleOpen(true)} disabled={!objData}>
            {hshLocalLabels.RTXT_ROLE_ADD}
          </AecButton>
        </div>
      </header>
      {strNotice ? (
        <p className="page__message" role="status">
          {strNotice}
        </p>
      ) : null}
      {strError || strSaveError ? (
        <p className="page__message page__message--error" role="alert">
          {strError || strSaveError}
        </p>
      ) : null}
      {objData ? (
        <Aece_PermissionMatrix
          // A reload replaces the unsaved choices with the stored ones.
          key={JSON.stringify(objData.arrRoles)}
          objMatrix={objData}
          hshLocalLabels={hshLocalLabels}
          fncOnSave={handleSave}
        />
      ) : null}
      {bolRoleOpen && objData ? (
        <Aece_PermissionRoleDialog
          arrPermissions={objData.arrPermissions}
          hshLocalLabels={hshLocalLabels}
          onClose={() => setBolRoleOpen(false)}
          fncOnCreated={handleRoleCreated}
        />
      ) : null}
    </div>
  );
}
