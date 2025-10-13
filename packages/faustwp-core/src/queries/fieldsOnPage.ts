import { gql } from "@apollo/client";

export const FIELDS_ON_PAGE = gql`
  query Introspection_For_Page {
    __type(name: "Page") {
      name
      fields {
        name
      }
    }
  }
`;
