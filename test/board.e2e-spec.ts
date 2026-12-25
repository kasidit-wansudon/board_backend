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

  it('does not sign in or create anybody without a name', async () => {
    for (const body of [{}, { username: null }, { username: '' }]) {
      await api.post('/users/login').send(body).expect(400);
      await api.post('/users').send(body).expect(400);
    }
  });

  it('counts the comments of every post', async () => {
    const other = await api
      .post('/posts')
      .send({ user: username, category: 'Pets', title: 'T2', content: 'C2' })
      .expect(201);
    const second = other.body.data.id;
    try {
      for (const text of ['one', 'two']) {
        await api
          .post(`/posts/${post}/comments`)
          .send({ text, created_by: username, post_id: post })
          .expect(201);
      }
      const { body: posts } = await api
        .get('/posts')
        .query({ username })
        .expect(200);
      expect(posts.map((p) => [p.id, p.commentCount])).toEqual([
        [second, 0],
        [post, 2],
      ]);
      const one = await api.get(`/posts/${post}`).expect(200);
      expect(one.body).toMatchObject({
        commentCount: 2,
        user_info: { username },
      });
    } finally {
      const { body: comments } = await api.get(`/posts/${post}/comments`);
      for (const { id } of comments) {
        await api.delete(`/posts/${post}/comments/${id}`);
      }
      await api.delete(`/posts/${second}`);
    }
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
