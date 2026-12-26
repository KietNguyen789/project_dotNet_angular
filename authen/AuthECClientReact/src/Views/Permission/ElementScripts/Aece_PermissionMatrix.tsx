import { useState } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { togglePermission } from "~/Models/Permission/Aecm_Permission";
import type {
  PermissionMatrixDto,
  PermissionName,
} from "~/Models/Permission/Aecm_Permission";

type PermissionMatrixProps = {
  objMatrix: PermissionMatrixDto;
  hshLocalLabels: LabelTable;
  fncOnSave: (strRole: string, arrPermissions: PermissionName[]) => Promise<void>;
};

export function Aece_PermissionMatrix({
  objMatrix,
  hshLocalLabels,
  fncOnSave,
}: PermissionMatrixProps) {
  const [arrRoles, setArrRoles] = useState(objMatrix.arrRoles);
  const [strSavingRole, setStrSavingRole] = useState("");

  // "user.export" -> "RTXT_PERM_USER_EXPORT"
  const getLabelKey = (strPermission: PermissionName) =>
    `RTXT_PERM_${strPermission.replace(".", "_").toUpperCase()}`;

  function handleToggle(strRole: string, strPermission: PermissionName) {
    setArrRoles((arrPrevious) =>
      arrPrevious.map((objRole) =>
        objRole.strRole === strRole
          ? {
              ...objRole,
              arrPermissions: togglePermission(objRole.arrPermissions, strPermission),
            }
          : objRole,
      ),
    );
  }

  async function handleSave(strRole: string, arrPermissions: PermissionName[]) {
    setStrSavingRole(strRole);
    await fncOnSave(strRole, arrPermissions);
    setStrSavingRole("");
  }

  return (
    <div className="panel permission-matrix">
      <table>
        <thead>
          <tr>
            <th scope="col">{hshLocalLabels.RTXT_PERMISSION_COLUMN}</th>
            {arrRoles.map((objRole) => (
              <th key={objRole.strRole} scope="col">
                {objRole.strRole}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {objMatrix.arrPermissions.map((strPermission) => (
            <tr key={strPermission}>
              <th scope="row">
                {hshLocalLabels[getLabelKey(strPermission)]}
                <code>{strPermission}</code>
              </th>
              {arrRoles.map((objRole) => (
                <td key={objRole.strRole}>
                  <input
                    type="checkbox"
                    aria-label={`${objRole.strRole}: ${hshLocalLabels[getLabelKey(strPermission)]}`}
                    checked={objRole.arrPermissions.includes(strPermission)}
                    disabled={objRole.bolLocked}
                    onChange={() => handleToggle(objRole.strRole, strPermission)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td />
            {arrRoles.map((objRole) => (
              <td key={objRole.strRole}>
                {objRole.bolLocked ? (
                  <small>{hshLocalLabels.RTXT_PERMISSION_LOCKED}</small>
                ) : (
                  <AecButton
                    strSize="small"
                    bolLoading={strSavingRole === objRole.strRole}
                    onClick={() => handleSave(objRole.strRole, objRole.arrPermissions)}
                  >
                    {hshLocalLabels.RTXT_PERMISSION_SAVE}
                  </AecButton>
                )}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
