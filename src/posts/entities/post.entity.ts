// post.entity.ts
import { User } from 'src/users/entities/user.entity';
import { Comment } from 'src/comment/entities/comment.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  JoinColumn,
  ManyToOne,
  OneToMany,
  VirtualColumn,
} from 'typeorm';

@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user: string;

  @Column()
  category: string;

  @Column()
  title: string;

  @Column('text')
  content: string;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user', referencedColumnName: 'username' }) // ใช้ username แทน id
  user_info: User;

  @OneToMany(() => Comment, (comment) => comment.post)
  comments: Comment[];

  // Not a column of the table, and only there when a query asks for it.
  @VirtualColumn({
    type: 'int',
    select: false,
    query: (post) =>
      `SELECT COUNT(*) FROM comments WHERE comments.post_id = ${post}.id`,
    transformer: { from: Number, to: (count) => count }, // MySQL sends text
  })
  commentCount?: number;
}
