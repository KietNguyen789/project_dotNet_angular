import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import type {
  AuthMode,
  SignInValues,
  SignUpValues,
} from "~/Models/Auth/Aecm_Auth";
import { SignInThunk, SignUpThunk } from "~/Store/Auth/Aecc_AuthThunk";
import { messageCleared } from "~/Store/Auth/Aecm_AuthSlice";
import {
  selectAuthError,
  selectAuthLoading,
  selectAuthNotice,
} from "~/Store/Auth/Aecu_AuthSelector";
import { Aece_SignInForm } from "../ElementScripts/Aece_SignInForm";
import { Aece_SignUpForm } from "../ElementScripts/Aece_SignUpForm";
import "../Styles/Aecs_Auth.less";
export function Aecl_Auth() {
  const fncDispatch = useAppDispatch();
  const fncNavigate = useNavigate();
  const bolLoading = useAppSelector(selectAuthLoading);
  const strError = useAppSelector(selectAuthError) ?? "";
  const strNotice = useAppSelector(selectAuthNotice) ?? "";
  const [strMode, setStrMode] = useState<AuthMode>("signIn");
  const objRequestRef = useRef<{ abort: () => void } | null>(null);

  useEffect(() => {
    return () => {
      objRequestRef.current?.abort();
      fncDispatch(messageCleared());
    };
  }, [fncDispatch]);

  function handleChangeMode(strNextMode: AuthMode) {
    if (strNextMode === strMode) return;
    fncDispatch(messageCleared());
    setStrMode(strNextMode);
  }

  async function handleSignIn(objValues: SignInValues) {
    try {
      const objRequest = fncDispatch(SignInThunk(objValues));
      objRequestRef.current = objRequest;
      await objRequest.unwrap();
      fncNavigate("/");
    } catch {
      // The failure message is already stored in the auth slice (strError).
    } finally {
      objRequestRef.current = null;
    }
  }

  async function handleSignUp(objValues: SignUpValues) {
    try {
      const objRequest = fncDispatch(SignUpThunk(objValues));
      objRequestRef.current = objRequest;
      await objRequest.unwrap();
      setStrMode("signIn");
    } catch {
      // The failure message is already stored in the auth slice (strError).
    } finally {
      objRequestRef.current = null;
    }
  }

  const bolIsSignIn = strMode === "signIn";

  return (
    <div className="auth-page">
      <header className="auth-brand">
        <span aria-hidden="true">DF</span>
        <div>
          <strong>DocFlow</strong>
          <p>Create, sign and publish documents in one place.</p>
        </div>
      </header>
      <section className="auth-card">
        <h1 className="auth-card__title">
          {bolIsSignIn ? "Welcome back" : "Create your account"}
        </h1>
        <p className="auth-card__subtitle">
          {bolIsSignIn
            ? "Sign in to continue"
            : "Fill in the details below to sign up"}
        </p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={bolIsSignIn}
            className={`auth-tabs__tab${bolIsSignIn ? " auth-tabs__tab--active" : ""}`}
            onClick={() => handleChangeMode("signIn")}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!bolIsSignIn}
            className={`auth-tabs__tab${!bolIsSignIn ? " auth-tabs__tab--active" : ""}`}
            onClick={() => handleChangeMode("signUp")}
          >
            Sign up
          </button>
        </div>

        {bolIsSignIn ? (
          <Aece_SignInForm
            bolLoading={bolLoading}
            strError={strError}
            strNotice={strNotice}
            fncOnSubmit={handleSignIn}
          />
        ) : (
          <Aece_SignUpForm
            bolLoading={bolLoading}
            strError={strError}
            fncOnSubmit={handleSignUp}
          />
        )}
      </section>
    </div>
  );
}
