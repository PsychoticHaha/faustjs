import { getApolloClient } from "./../client";
import { FIELDS_ON_PAGE } from "./../queries/fieldsOnPage";

type __Field = {
  name: string;
}

export async function hasPolylang(): Promise<boolean> {
  const client = getApolloClient();

  const res = await client.query({
    query: FIELDS_ON_PAGE
  });
  
  if (res) {
    const fields = res.data.__type.fields;
    return fields.some((field: __Field) => field.name === "language");
  }

  return false;
}