import { useState } from "react";
import type { FormEvent } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import {
  validateSignIn,
  type SignInErrors,
  type SignInValues,
} from "~/Models/Auth/Aecm_Auth";

interface SignInFormProps {
  bolLoading: boolean;
  strError: string;
  strNotice: string;
  fncOnSubmit: (objValues: SignInValues) => void;
}

export function Aece_SignInForm(objProps: SignInFormProps) {
  const { bolLoading, strError, strNotice, fncOnSubmit } = objProps;
  const [objValues, setObjValues] = useState<SignInValues>({
    email: "",
    password: "",
  });
  const [objErrors, setObjErrors] = useState<SignInErrors>({});

  function handleChangeField(strField: keyof SignInValues, strValue: string) {
    setObjValues((objPrevious) => ({ ...objPrevious, [strField]: strValue }));
    setObjErrors((objPrevious) => ({ ...objPrevious, [strField]: undefined }));
  }

  function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    const objFoundErrors = validateSignIn(objValues);
    setObjErrors(objFoundErrors);
    if (Object.keys(objFoundErrors).length > 0) return;
    fncOnSubmit(objValues);
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AecInput
        strLabel="Email"
        type="email"
        name="email"
        autoComplete="email"
        value={objValues.email}
        strError={objErrors.email}
        onChange={(objEvent) => handleChangeField("email", objEvent.target.value)}
        bolBlock
      />

      <AecInput
        strLabel="Password"
        type="password"
        name="password"
        autoComplete="current-password"
        value={objValues.password}
        strError={objErrors.password}
        onChange={(objEvent) =>
          handleChangeField("password", objEvent.target.value)
        }
        bolBlock
      />

      {strNotice ? (
        <p className="auth-form__notice" role="status">
          {strNotice}
        </p>
      ) : null}
      {strError ? (
        <p className="auth-form__error" role="alert">
          {strError}
        </p>
      ) : null}

      <AecButton
        type="submit"
        strVariant="primary"
        strSize="large"
        bolLoading={bolLoading}
        bolBlock
      >
        Sign in
      </AecButton>
    </form>
  );
}
