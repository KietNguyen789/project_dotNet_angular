import { useState } from "react";
import type { FormEvent } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import {
  validateSignUp,
  type SignUpErrors,
  type SignUpValues,
} from "~/Models/Auth/Aecm_Auth";

interface SignUpFormProps {
  bolLoading: boolean;
  strError: string;
  fncOnSubmit: (objValues: SignUpValues) => void;
}

export function Aece_SignUpForm(objProps: SignUpFormProps) {
  const { bolLoading, strError, fncOnSubmit } = objProps;
  const [objValues, setObjValues] = useState<SignUpValues>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [objErrors, setObjErrors] = useState<SignUpErrors>({});

  function handleChangeField(strField: keyof SignUpValues, strValue: string) {
    setObjValues((objPrevious) => ({ ...objPrevious, [strField]: strValue }));
    setObjErrors((objPrevious) => ({ ...objPrevious, [strField]: undefined }));
  }

  function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    const objFoundErrors = validateSignUp(objValues);
    setObjErrors(objFoundErrors);
    if (Object.keys(objFoundErrors).length > 0) return;
    fncOnSubmit(objValues);
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AecInput
        strLabel="Full name"
        name="fullName"
        autoComplete="name"
        value={objValues.fullName}
        strError={objErrors.fullName}
        onChange={(objEvent) =>
          handleChangeField("fullName", objEvent.target.value)
        }
        bolBlock
      />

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
        autoComplete="new-password"
        value={objValues.password}
        strError={objErrors.password}
        onChange={(objEvent) =>
          handleChangeField("password", objEvent.target.value)
        }
        bolBlock
      />

      <AecInput
        strLabel="Confirm password"
        type="password"
        name="confirmPassword"
        autoComplete="new-password"
        value={objValues.confirmPassword}
        strError={objErrors.confirmPassword}
        onChange={(objEvent) =>
          handleChangeField("confirmPassword", objEvent.target.value)
        }
        bolBlock
      />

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
        Create account
      </AecButton>
    </form>
  );
}
