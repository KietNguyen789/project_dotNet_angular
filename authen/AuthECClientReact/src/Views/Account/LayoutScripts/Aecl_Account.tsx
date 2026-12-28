import { useCallback, useMemo, useState } from "react";
import {
  SalAjxDeleteAccount,
  SalAjxUpdateAccountRole,
} from "~/Controller/Account/Aecc_Account";
import { SalAjxGetPermissionMatrix } from "~/Controller/Permission/Aecc_Permission";
import { SalAjxExportUsers } from "~/Controller/Report/Aecc_Report";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { SalDownloadBase64File } from "~/Gadgets/Aecg_File";
import { SalFormatLabel, SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useAppSelector } from "~/Gadgets/Aecg_Store";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import type { AccountDto } from "~/Models/Account/Aecm_Account";
import { STR_ACCOUNT_RESOURCE } from "~/Resources/Aecr_Account";
import { selectAuthUser } from "~/Store/Auth/Aecu_AuthSelector";
import { selectHasPermission } from "~/Store/Permission/Aecu_PermissionSelector";
import { Aece_AccountImportDialog } from "../ElementScripts/Aece_AccountImportDialog";
import { Aece_AccountTable } from "../ElementScripts/Aece_AccountTable";
import "../Styles/Aecs_Account.less";

export function Aecl_Account() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_ACCOUNT_RESOURCE), []);
  const bolCanExport = useAppSelector(selectHasPermission("user.export"));
  const bolCanImport = useAppSelector(selectHasPermission("user.import"));
  const bolIsAdmin = useAppSelector(selectAuthUser)?.role === "Admin";
  const [intVersion, setIntVersion] = useState(0);
  const [intProgress, setIntProgress] = useState<number | null>(null);
  const [bolImportOpen, setBolImportOpen] = useState(false);
  const [objDeleting, setObjDeleting] = useState<AccountDto | null>(null);
  const [strNotice, setStrNotice] = useState("");
  const [strError, setStrError] = useState("");

  // Only an administrator may change a role.
  const { objData: arrLoadedRoles } = useRequest(
    useCallback(
      async () =>
        bolIsAdmin
          ? (await SalAjxGetPermissionMatrix()).arrRoles.map((objRole) => objRole.strRole)
          : [],
      [bolIsAdmin],
    ),
  );
  const arrRoles = useMemo(() => arrLoadedRoles ?? [], [arrLoadedRoles]);

  const handleChangeRole = useCallback(
    async (objAccount: AccountDto, strRole: string) => {
      setStrNotice("");
      setStrError("");
      try {
        await SalAjxUpdateAccountRole(String(objAccount.id), strRole);
        setIntVersion((intPrevious) => intPrevious + 1);
        setStrNotice(SalFormatLabel(hshLocalLabels.RTXT_ROLE_DONE, objAccount.email, strRole));
      } catch (ex) {
        setStrError(ex instanceof Error ? ex.message : String(ex));
      }
    },
    [hshLocalLabels],
  );

  async function runTask(fncTask: () => Promise<string>) {
    setStrNotice("");
    setStrError("");
    try {
      setStrNotice(await fncTask());
    } catch (ex) {
      setStrError(ex instanceof Error ? ex.message : String(ex));
    }
  }

  async function handleExport() {
    setIntProgress(0);
    await runTask(async () => {
      const objFile = await SalAjxExportUsers(setIntProgress);
      SalDownloadBase64File(
        objFile.strContentBase64,
        objFile.strMimeType,
        objFile.strFileName,
      );
      return SalFormatLabel(hshLocalLabels.RTXT_EXPORT_DONE, objFile.strFileName);
    });
    setIntProgress(null);
  }

  async function handleDelete(objAccount: AccountDto) {
    setObjDeleting(null);
    await runTask(async () => {
      await SalAjxDeleteAccount(String(objAccount.id));
      setIntVersion((intPrevious) => intPrevious + 1);
      return SalFormatLabel(hshLocalLabels.RTXT_DELETE_DONE, objAccount.email);
    });
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{hshLocalLabels.RTXT_ACCOUNT_TITLE}</h1>
          <p>{hshLocalLabels.RTXT_ACCOUNT_DESC}</p>
        </div>
        <div className="page__actions">
          {bolCanImport ? (
            <AecButton strVariant="secondary" onClick={() => setBolImportOpen(true)}>
              {hshLocalLabels.RTXT_IMPORT}
            </AecButton>
          ) : null}
          {bolCanExport ? (
            <AecButton onClick={handleExport} bolLoading={intProgress !== null}>
              {intProgress === null
                ? hshLocalLabels.RTXT_EXPORT
                : SalFormatLabel(hshLocalLabels.RTXT_EXPORT_PROGRESS, intProgress)}
            </AecButton>
          ) : null}
        </div>
      </header>

      {strNotice ? (
        <p className="page__message" role="status">
          {strNotice}
        </p>
      ) : null}
      {strError ? (
        <p className="page__message page__message--error" role="alert">
          {strError}
        </p>
      ) : null}

      <Aece_AccountTable
        intVersion={intVersion}
        bolCanDelete={bolIsAdmin}
        arrRoles={arrRoles}
        hshLocalLabels={hshLocalLabels}
        fncOnDelete={setObjDeleting}
        fncOnChangeRole={handleChangeRole}
      />

      {bolImportOpen ? (
        <Aece_AccountImportDialog
          hshLocalLabels={hshLocalLabels}
          onClose={() => setBolImportOpen(false)}
          fncOnImported={() => setIntVersion((intPrevious) => intPrevious + 1)}
        />
      ) : null}

      {objDeleting ? (
        <AecDialog
          bolOpen
          strTitle={hshLocalLabels.RTXT_DELETE_TITLE}
          onClose={() => setObjDeleting(null)}
          objFooter={
            <>
              <AecButton strVariant="secondary" onClick={() => setObjDeleting(null)}>
                {hshLocalLabels.RTXT_CANCEL}
              </AecButton>
              <AecButton strVariant="danger" onClick={() => handleDelete(objDeleting)}>
                {hshLocalLabels.RTXT_DELETE}
              </AecButton>
            </>
          }
        >
          {SalFormatLabel(hshLocalLabels.RTXT_DELETE_CONFIRM, objDeleting.email)}
        </AecDialog>
      ) : null}
    </div>
  );
}
