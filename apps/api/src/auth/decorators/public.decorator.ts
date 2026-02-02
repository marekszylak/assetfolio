import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Oznacza endpoint jako publiczny – bez wymagania JWT (Cognito).
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
