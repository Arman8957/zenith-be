import { PartialType } from '@nestjs/mapped-types';
import { AddRestrictedAppDto } from './add-restricted-app.dto';

export class UpdateRestrictedAppDto extends PartialType(AddRestrictedAppDto) {}

