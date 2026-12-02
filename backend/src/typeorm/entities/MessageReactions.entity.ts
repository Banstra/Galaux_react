import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { MessagesEntity } from './Messages.entity';
import { UsersEntity } from './Users.entity';

@Index('message_reactions_pkey', ['messageId', 'userId'], { unique: true })
@Entity('message_reactions', { schema: 'public' })
export class MessageReactionsEntity {
  @Column('integer', { primary: true, name: 'message_id' })
  messageId!: number;

  @Column('integer', { primary: true, name: 'user_id' })
  userId!: number;

  @Column('character varying', { name: 'reaction', length: 20 })
  reaction!: string;

  @Column('timestamp with time zone', {
    name: 'created_at',
    default: () => 'now()',
  })
  createdAt!: Date;

  @ManyToOne(() => MessagesEntity, (message) => message.messageReactions)
  @JoinColumn([{ name: 'message_id', referencedColumnName: 'id' }])
  message!: MessagesEntity;

  @ManyToOne(() => UsersEntity, (user) => user.messageReactions)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
