import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { LightControlService } from '../application/light-control.service';

@Controller('light-control')
@UseGuards(AuthGuard('jwt'))
export class LightControlController {
  constructor(private readonly lightControlService: LightControlService) {}

  @Get('mobile')
  getMobileView() {
    return this.lightControlService.getMobileStatus();
  }

  @Get('web')
  getWebView() {
    return this.lightControlService.getWebStatus();
  }
}
