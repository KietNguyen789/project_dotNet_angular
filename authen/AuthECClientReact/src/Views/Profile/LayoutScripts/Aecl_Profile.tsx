import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import type {
  ProfileDto,
  ProfileFormValues,
} from "~/Models/Profile/Aecm_Profile";
import {
  GetPositionOptionsThunk,
  GetProfileThunk,
  UpdateProfileThunk,
} from "~/Store/Profile/Aecc_ProfileThunk";
import {
  selectPositionOptions,
  selectProfile,
  selectProfileError,
  selectProfileSaving,
  selectProfileStatus,
} from "~/Store/Profile/Aecu_ProfileSelector";
import { Aece_ProfileCard } from "../ElementScripts/Aece_ProfileCard";
import { Aece_ProfileForm } from "../ElementScripts/Aece_ProfileForm";
import "../Styles/Aecs_Profile.less";
import { useLocation } from "react-router-dom";

export function Aecl_Profile() {
  const fncDispatch = useAppDispatch();
  const objStoreProfile = useAppSelector(selectProfile);
  const arrPositionOptions = useAppSelector(selectPositionOptions);
  const strStatus = useAppSelector(selectProfileStatus);
  const strError = useAppSelector(selectProfileError);
  const bolSaving = useAppSelector(selectProfileSaving);
  const [strNotice, setStrNotice] = useState("");
  const [strSaveError, setStrSaveError] = useState("");
  const [objSaved, setObjSaved] = useState<ProfileDto | null>(null);
  const objLocation = useLocation();
  const objRowFromState = objLocation.state?.objRow as ProfileDto | undefined;
  // Priority: just-saved data > row picked in the account table > logged-in user.
  const objAccount = objSaved ?? objRowFromState ?? objStoreProfile;

  useEffect(() => {
    // Only load the logged-in user's profile when no account row was passed in.
    const objProfileRequest = objRowFromState
      ? null
      : fncDispatch(GetProfileThunk());
    const objPositionRequest = fncDispatch(GetPositionOptionsThunk());

    return () => {
      objProfileRequest?.abort();
      objPositionRequest.abort();
    };
  }, [fncDispatch, objRowFromState]);

  async function handleSave(objValues: ProfileFormValues): Promise<boolean> {
    setStrNotice("");
    setStrSaveError("");
    try {
      const objUpdated = await fncDispatch(
        UpdateProfileThunk(objValues),
      ).unwrap();
      setObjSaved(objUpdated);
      setStrNotice("Saved");
      return true;
    } catch (ex) {
      const strMessage = ex instanceof Error ? ex.message : "Save failed";
      setStrSaveError(
        strMessage.includes("400")
          ? "Could not save: the email already exists or the data is invalid."
          : strMessage.includes("403")
            ? "You do not have permission to change this."
            : "Could not save changes. Please try again.",
      );
      return false;
    }
  }

  if (strStatus === "loading" && !objAccount) {
    return <div className="profile-loading">Loading profile...</div>;
  }

  if (strError && !objAccount) {
    return <div className="profile-error">{strError}</div>;
  }

  if (!objAccount) {
    return null;
  }

  return (
    <div className="profile-page">
      <div className="profile-layout">
        <Aece_ProfileCard objProfile={objAccount} />
        <Aece_ProfileForm
          key={objAccount.id}
          objProfile={objAccount}
          arrPositionOptions={arrPositionOptions}
          bolSaving={bolSaving}
          strNotice={strNotice}
          strError={strSaveError}
          fncOnSave={handleSave}
        />
      </div>
    </div>
  );
}
