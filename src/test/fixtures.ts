import { FIELD } from "@/lib/application/fields";

export const VALID_CITY_FIELDS: Readonly<Record<string, string>> = {
  [FIELD.fullName]: "Jane O'Neil-Smith",
  [FIELD.mobile]: "07123 456789",
  [FIELD.email]: "Jane.Smith@Example.co.uk",
  [FIELD.postcode]: "ab10 1ab",
  [FIELD.ownVan]: "yes",
  [FIELD.licenceYears]: "3-5",
  [FIELD.multiDropExperience]: "no",
  [FIELD.startDate]: "1-week",
  [FIELD.consent]: "yes",
  [FIELD.location]: "aberdeen",
};

export function toFormData(fields: Readonly<Record<string, string | undefined>>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) formData.set(key, value);
  }
  return formData;
}
