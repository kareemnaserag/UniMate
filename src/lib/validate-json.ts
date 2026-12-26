import { NextResponse } from "next/server";
import { z } from "zod";

type JsonValidation<TSchema extends z.ZodType> =
  | { success: true; data: z.output<TSchema> }
  | { success: false; response: NextResponse };

export async function validateJson<TSchema extends z.ZodType>(
  request: Request,
  schema: TSchema,
): Promise<JsonValidation<TSchema>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        success: false,
        response: NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }),
      };
    }
    throw error;
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    return {
      success: false,
      response: NextResponse.json(
        {
          error: "Request validation failed.",
          issues: result.error.issues.map(({ path, message }) => ({ path, message })),
        },
        { status: 400 },
      ),
    };
  }

  return { success: true, data: result.data };
}
