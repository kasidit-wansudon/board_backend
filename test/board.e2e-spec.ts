import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { User } from '../src/users/entities/user.entity';

describe('Board (e2e)', () => {
  let app: INestApplication;
  let api: ReturnType<typeof request>;
  let user: User;
  let post: number;
  const username = `e2e-${Date.now()}`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();
    api = request(app.getHttpServer());

    user = (await api.post('/users/login').send({ username }).expect(201)).body;
    const created = await api
      .post('/posts')
      .send({ user: username, category: 'Food', title: 'T', content: 'C' })
      .expect(201);
    post = created.body.data.id;
  });

  afterAll(async () => {
    if (post) await api.delete(`/posts/${post}`);
    if (user) await app.get(DataSource).getRepository(User).delete(user.id);
    await app.close();
  });

  it('shows users without private fields and does not delete them', async () => {
    const { id, avatar_url } = user;
    const one = await api.get(`/users/${id}`).expect(200);
    expect(one.body).toEqual({ id, username, avatar_url });
    const all = await api.get('/users').expect(200);
    expect(all.body).toContainEqual({ id, username, avatar_url });

    await api.get('/users/0').expect(404);
    await api.get('/users/abc').expect(400);
    await api.delete(`/users/${id}`).expect(404);
  });

  it('creates, changes and deletes a comment', async () => {
    const comments = `/posts/${post}/comments`;
    const { body: comment } = await api
      .post(comments)
      .send({ text: 'first', created_by: username, post_id: post })
      .expect(201);
    const one = `${comments}/${comment.id}`;

    await api.patch(one).send({ text: '' }).expect(400);
    await api
      .patch(`/posts/0/comments/${comment.id}`)
      .send({ text: 'x' })
      .expect(404);
    await api
      .patch(one)
      .send({ text: 'second', created_by: 'somebody else' })
      .expect(200);
    const list = await api.get(comments).expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject({
      text: 'second',
      created_by: username,
      created_at: comment.created_at,
    });

    await api.delete(one).expect(204);
    await api.delete(one).expect(404);
    expect((await api.get(comments)).body).toEqual([]);
  });
});
