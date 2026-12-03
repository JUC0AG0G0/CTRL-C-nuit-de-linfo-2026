import { applyDecorators, Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, getSchemaPath } from '@nestjs/swagger';
import { PageMetaDto } from './page.dto';

/** Documente une réponse `{ items: Model[], total, page, parPage }` dans Swagger. */
export function ApiPageResponse<T extends Type<unknown>>(model: T) {
  return applyDecorators(
    ApiExtraModels(PageMetaDto, model),
    ApiOkResponse({
      schema: {
        allOf: [
          { $ref: getSchemaPath(PageMetaDto) },
          {
            properties: {
              items: { type: 'array', items: { $ref: getSchemaPath(model) } },
            },
            required: ['items'],
          },
        ],
      },
    }),
  );
}
