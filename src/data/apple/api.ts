import * as v from 'valibot';
import { reportError } from '../../observability/report';

/** Asks the API for the data of a path. What arrives is still to be validated. */
export async function fetchApi(
  path: string,
  signal: AbortSignal,
): Promise<unknown> {
  const response = await fetch(import.meta.env.VITE_API_URL + path, {
    signal,
  });
  if (!response.ok) {
    throw new Error(
      `The API answered with status ${String(response.status)} to the request for ${path}`,
    );
  }
  return response.json();
}

/** The data, with the type of the schema. If they are not valid, an error says which fields fail. */
export function validate<T>(
  schema: v.GenericSchema<unknown, T>,
  data: unknown,
  name: string,
) {
  const result = v.safeParse(schema, data);
  if (result.success) return result.output;
  throw new Error(`${name} is not valid\n${v.summarize(result.issues)}`);
}

/** The items that are valid. The others are logged and left out. */
export function validItems<T>(
  schema: v.GenericSchema<unknown, T>,
  items: unknown[],
  name: (position: number) => string,
) {
  return items.flatMap((item, index) => {
    try {
      return [validate(schema, item, name(index + 1))];
    } catch (error) {
      reportError(error);
      return [];
    }
  });
}
