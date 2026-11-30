import {
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server } from 'socket.io';
import type { Course } from './domain/course.js';

@WebSocketGateway({
  namespace: '/events',
  cors: {
    origin: (origin, callback) => {
      const allowedOrigins = process.env.CORS_ORIGINS?.split(',').map((item) =>
        item.trim(),
      );
      if (!origin || allowedOrigins?.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origin not allowed'), false);
      }
    },
  },
})
export class CoursesGateway implements OnGatewayInit {
  @WebSocketServer()
  private server: Server;

  afterInit(server: Server): void {
    this.server = server;
  }

  publishCourseCreated(course: Course): void {
    this.server.emit('course.created', {
      id: course.id,
      title: course.title,
      level: course.level,
    });
  }
}
