import { FormEvent } from "react";
import { ResearchRequest } from "@/lib/research-request";

export type ResearchFormValues = {
  mode: ResearchRequest["mode"];
  primaryName: string;
  industry: string;
  listInput: string;
};

type ResearchFormProps = {
  values: ResearchFormValues;
  error: string;
  onChange: (values: ResearchFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function ResearchForm({
  values,
  error,
  onChange,
  onSubmit,
}: ResearchFormProps) {
  const isProductMode = values.mode === "product";

  function changeMode(mode: ResearchRequest["mode"]) {
    onChange({ ...values, mode });
  }

  return (
    <form className="scope-form" onSubmit={onSubmit} noValidate>
      <fieldset className="mode-selector">
        <legend>Research scope</legend>
        <div className="mode-options">
          <label className={isProductMode ? "mode-option active" : "mode-option"}>
            <input
              type="radio"
              name="research-mode"
              value="product"
              checked={isProductMode}
              onChange={() => changeMode("product")}
            />
            <span>Product / Company</span>
          </label>
          <label className={!isProductMode ? "mode-option active" : "mode-option"}>
            <input
              type="radio"
              name="research-mode"
              value="industry"
              checked={!isProductMode}
              onChange={() => changeMode("industry")}
            />
            <span>Industry / Market</span>
          </label>
        </div>
      </fieldset>

      <div className="field-group">
        <label htmlFor="primary-name">
          {isProductMode ? "Product or company" : "Industry or market"}
        </label>
        <input
          id="primary-name"
          name="primary-name"
          type="text"
          value={values.primaryName}
          onChange={(event) => {
            onChange({ ...values, primaryName: event.target.value });
          }}
          placeholder={
            isProductMode
              ? "e.g. Dyson Airwrap, Nike, Notion"
              : "e.g. Electric vehicles, semiconductor manufacturing"
          }
          aria-describedby={error ? "primary-error" : undefined}
          aria-invalid={Boolean(error)}
        />
        {error ? (
          <p className="field-error" id="primary-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {isProductMode ? (
        <div className="field-group">
          <label htmlFor="industry">
            Industry or category <span>(optional)</span>
          </label>
          <input
            id="industry"
            name="industry"
            type="text"
            value={values.industry}
            onChange={(event) => {
              onChange({ ...values, industry: event.target.value });
            }}
            placeholder="e.g. Beauty & personal care"
          />
        </div>
      ) : null}

      <div className="field-group">
        <label htmlFor="included-names">
          {isProductMode ? "Competitors" : "Companies to include"}{" "}
          <span>(optional)</span>
        </label>
        <input
          id="included-names"
          name="included-names"
          type="text"
          value={values.listInput}
          onChange={(event) => {
            onChange({ ...values, listInput: event.target.value });
          }}
          placeholder={
            isProductMode
              ? "e.g. Shark FlexStyle, T3 Aire 360"
              : "e.g. Tesla, BYD, Rivian"
          }
        />
      </div>

      <button className="submit-button" type="submit">
        <span>Generate briefing</span>
        <span className="button-arrow" aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
