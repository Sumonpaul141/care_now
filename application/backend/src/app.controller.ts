import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';
import { ResponseMessage } from './common/decorators/response-message.decorator';

@Controller('health')
export class AppController {
  @Public()
  @Get()
  @ResponseMessage('Service is healthy')
  check(): { status: 'ok'; uptime: number } {
    return { status: 'ok', uptime: Math.round(process.uptime()) };
  }
}
