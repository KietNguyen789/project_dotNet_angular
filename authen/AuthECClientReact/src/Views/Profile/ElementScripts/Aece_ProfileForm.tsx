import { useState } from "react";
import type { FormEvent } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import {
  buildProfileFormValues,
  validateProfile,
} from "~/Models/Profile/Aecm_Profile";
import type {
  ProfileDto,
  ProfileFormErrors,
  ProfileFormValues,
  ProfilePositionOption,
} from "~/Models/Profile/Aecm_Profile";

interface ProfileFormProps {
  objProfile: ProfileDto;
  arrPositionOptions: ProfilePositionOption[];
  bolSaving: boolean;
  strNotice: string;
  strError: string;
  fncOnSave: (objValues: ProfileFormValues) => Promise<boolean>;
}

const arrGenderOptions = [
  { intValue: 1, strLabel: "Male" },
  { intValue: 0, strLabel: "Female" },
];

export function Aece_ProfileForm(objProps: ProfileFormProps) {
  const { objProfile, bolSaving, strNotice, strError, fncOnSave } = objProps;
  const [objFormValues, setObjFormValues] = useState<ProfileFormValues>(() =>
    buildProfileFormValues(objProfile),
  );
  const [objErrors, setObjErrors] = useState<ProfileFormErrors>({});
  const arrVisibleOptions = objProps.arrPositionOptions.some(
    (objOption) => objOption.strValue === objFormValues.db.role,
  )
    ? objProps.arrPositionOptions
    : [
        {
          strValue: objFormValues.db.role,
          strLabel: objFormValues.db.role,
        },
        ...objProps.arrPositionOptions,
      ];

  function handleChangeDbField<TKey extends keyof ProfileDto>(
    strField: TKey,
    objValue: ProfileDto[TKey],
  ) {
    setObjFormValues((objPrevious) => ({
      ...objPrevious,
      db: {
        ...objPrevious.db,
        [strField]: objValue,
      },
    }));
    setObjErrors((objPrevious) => ({ ...objPrevious, [strField]: undefined }));
  }

  function handleChangeDateOfBirth(strValue: string) {
    setObjFormValues((objPrevious) => ({
      ...objPrevious,
      date_of_birth: strValue,
    }));
  }

  async function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    const objValidation = validateProfile(objFormValues);
    setObjErrors(objValidation);
    if (Object.keys(objValidation).length > 0) return;

    const bolSaved = await fncOnSave(objFormValues);
    // Never keep a typed password in the form after it has been saved.
    if (bolSaved) handleChangeDbField("password", "");
  }

  return (
    <section className="profile-form-panel">
      <form className="profile-form" onSubmit={handleSubmit} noValidate>
        <AecInput
          strLabel="Full name"
          value={objFormValues.db.fullName}
          onChange={(objEvent) =>
            handleChangeDbField("fullName", objEvent.target.value)
          }
          bolBlock
        />

        <AecInput
          strLabel="Account"
          type="email"
          value={objFormValues.db.email}
          strError={objErrors.email}
          onChange={(objEvent) =>
            handleChangeDbField("email", objEvent.target.value)
          }
          bolBlock
        />

        <AecInput
          strLabel="Password"
          type="password"
          placeholder="Leave blank to keep the current password"
          autoComplete="new-password"
          value={objFormValues.db.password}
          strError={objErrors.password}
          onChange={(objEvent) =>
            handleChangeDbField("password", objEvent.target.value)
          }
          bolBlock
        />

        <AecInput
          strLabel="Phone_number"
          type="tel"
          value={objFormValues.db.phone_number}
          strError={objErrors.phone_number}
          onChange={(objEvent) =>
            handleChangeDbField("phone_number", objEvent.target.value)
          }
          bolBlock
        />

        <label className="profile-form__field">
          <span className="profile-form__label">Gender</span>
          <select
            className="profile-form__select"
            value={objFormValues.db.gender}
            onChange={(objEvent) =>
              handleChangeDbField("gender", Number(objEvent.target.value))
            }
          >
            {arrGenderOptions.map((objOption) => (
              <option key={objOption.intValue} value={objOption.intValue}>
                {objOption.strLabel}
              </option>
            ))}
          </select>
        </label>

        <AecInput
          strLabel="Date of birth"
          strClassName="profile-form__input-date"
          type="date"
          value={objFormValues.date_of_birth}
          onChange={(objEvent) =>
            handleChangeDateOfBirth(objEvent.target.value)
          }
          bolBlock
        />

        <label className="profile-form__field">
          <span className="profile-form__label">Position</span>
          <select
            className="profile-form__select"
            value={objFormValues.db.role}
            onChange={(objEvent) =>
              handleChangeDbField("role", objEvent.target.value)
            }
          >
            {arrVisibleOptions.map((objOption) => (
              <option key={objOption.strValue} value={objOption.strValue}>
                {objOption.strLabel}
              </option>
            ))}
          </select>
        </label>

        <AecInput
          strLabel="Staff Note"
          type="text"
          value={objFormValues.db.Info}
          strError={objErrors.Info}
          onChange={(objEvent) =>
            handleChangeDbField("Info", objEvent.target.value)
          }
          bolBlock
        />

        <div className="profile-form__actions">
          <AecButton
            type="submit"
            strVariant="primary"
            bolLoading={bolSaving}
            disabled={bolSaving}
          >
            Save changes
          </AecButton>
          {strNotice ? (
            <p className="profile-form__notice" role="status">
              {strNotice}
            </p>
          ) : null}
          {strError ? (
            <p className="profile-form__error" role="alert">
              {strError}
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}
