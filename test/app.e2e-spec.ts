import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { SensorData } from './../src/sensor/domain/sensor.entity';

const sensorIds = ['S1', 'S2', 'S3', 'S4', 'S5'];

interface WebSensor {
  id: string;
  deviceName: string;
  reading: { current: number; unit: string; isOptimal: boolean };
  status: { battery: string; lastSeen: string };
}

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let bearer: string;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        username: 'admin',
        password: process.env.ADMIN_PASSWORD ?? 'password123',
      })
      .expect(201);
    bearer = 'Bearer ' + (login.body as { access_token: string }).access_token;
  });

  it.each([
    '/sensor/mobile/dashboard',
    '/sensor/web/analytics',
    '/sensor/web/dashboard',
    '/light-control/web',
    '/light-control/mobile',
  ])('menolak akses anonim ke %s', async (route) => {
    await request(app.getHttpServer()).get(route).expect(401);
  });

  it('menolak kredensial salah dan menerima token untuk alias dashboard', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'admin', password: 'salah' })
      .expect(401);
    await request(app.getHttpServer())
      .get('/sensor/web/dashboard')
      .set('Authorization', bearer)
      .expect(200);
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('menolak token yang sudah kedaluwarsa', async () => {
    const expired = app.get(JwtService).sign(
      { sub: 'user-001', username: 'admin', role: 'ADMIN' },
      { expiresIn: -1 },
    );
    await request(app.getHttpServer())
      .get('/sensor/web/dashboard')
      .set('Authorization', 'Bearer ' + expired)
      .expect(401);
  });

  it('/sensor/mobile/dashboard hanya mengirim ringkasan', () => {
    return request(app.getHttpServer())
      .get('/sensor/mobile/dashboard')
      .set('Authorization', bearer)
      .expect(200)
      .expect([
        { id: 'S1', v: 28.5, u: '°C', st: 'OK', batt: 'GOOD' },
        { id: 'S2', v: 24.5, u: '°C', st: 'OK', batt: 'GOOD' },
        { id: 'S3', v: 1012, u: 'hPa', st: 'WARN', batt: 'GOOD' },
        { id: 'S4', v: 88.2, u: '°C', st: 'WARN', batt: 'GOOD' },
        { id: 'S5', v: 12, u: '%', st: 'OK', batt: 'GOOD' },
      ]);
  });

  it('/sensor/web/analytics mengirim detail dengan timestamp ISO', async () => {
    const response = await request(app.getHttpServer())
      .get('/sensor/web/analytics')
      .set('Authorization', bearer)
      .expect(200);

    const sensors = response.body as WebSensor[];
    expect(sensors.map((sensor) => sensor.id)).toEqual(sensorIds);
    expect(sensors[0]).toEqual({
      id: 'S1',
      deviceName: 'DHT22-V2',
      reading: { current: 28.5, unit: '°C', isOptimal: true },
      status: { battery: '85%', lastSeen: expect.any(String) },
    });
    const mobile = await request(app.getHttpServer())
      .get('/sensor/mobile/dashboard')
      .set('Authorization', bearer)
      .expect(200);
    expect(
      sensors.map(({ id, reading, status }) => ({
        id,
        v: reading.current,
        u: reading.unit,
        st: reading.isOptimal ? 'OK' : 'WARN',
        batt: Number.parseInt(status.battery, 10) < 20 ? 'LOW' : 'GOOD',
      })),
    ).toEqual(mobile.body);
    for (const { status } of sensors) {
      expect(new Date(status.lastSeen).toISOString()).toBe(status.lastSeen);
    }
  });

  it('perubahan aturan domain tercermin di kedua endpoint sensor', async () => {
    jest.spyOn(SensorData.prototype, 'isNormal').mockImplementation(function (
      this: SensorData,
    ) {
      return this.value >= 10 && this.value <= 25;
    });
    jest.spyOn(SensorData.prototype, 'isBatteryCritical').mockReturnValue(true);

    await request(app.getHttpServer())
      .get('/sensor/mobile/dashboard')
      .set('Authorization', bearer)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toContainEqual({
          id: 'S1',
          v: 28.5,
          u: '°C',
          st: 'WARN',
          batt: 'LOW',
        });
      });
    await request(app.getHttpServer())
      .get('/sensor/web/analytics')
      .set('Authorization', bearer)
      .expect(200)
      .expect(({ body }) => {
        const sensors = body as WebSensor[];
        expect(sensors[0].reading.isOptimal).toBe(false);
        expect(sensors[1].reading.isOptimal).toBe(true);
      });
  });

  it('/light-control/mobile hanya mengirim status lampu', () => {
    return request(app.getHttpServer())
      .get('/light-control/mobile')
      .set('Authorization', bearer)
      .expect(200)
      .expect({ isOn: true });
  });

  it('/light-control/web menyertakan kecerahan lampu', () => {
    return request(app.getHttpServer())
      .get('/light-control/web')
      .set('Authorization', bearer)
      .expect(200)
      .expect({ isOn: true, brightness: 75 });
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await app.close();
  });
});
