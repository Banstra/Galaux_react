import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { MessageAttachmentsEntity } from "./MessageAttachments.entity";
import { MessageReactionsEntity } from "./MessageReactions.entity";
import { UsersEntity } from "./Users.entity";

@Index(
  'messages_receiver_id_sender_id_created_at_idx',
  ['receiverId', 'senderId', 'createdAt'],
  {},
)
@Index(
  'messages_sender_id_receiver_id_created_at_idx',
  ['senderId', 'receiverId', 'createdAt'],
  {},
)
@Index('messages_receiver_id_read_at_idx', ['receiverId', 'readAt'], {})
@Entity('messages', { schema: 'public' })
export class MessagesEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'sender_id' })
  senderId!: string;

  @Column('bigint', { name: 'receiver_id' })
  receiverId!: string;

  @Column('text', { name: 'content' })
  content!: string;

  @Column('timestamp with time zone', { name: 'read_at', nullable: true })
  readAt!: Date | null;

  @Column('timestamp with time zone', {
    name: 'created_at',
    default: () => 'now()',
  })
  createdAt!: Date;

  @Column('timestamp with time zone', {
    name: 'updated_at',
    default: () => 'now()',
  })
  updatedAt!: Date;

  @OneToMany(() => MessageAttachmentsEntity, (attachment) => attachment.message)
  messageAttachments!: MessageAttachmentsEntity[];

  @OneToMany(() => MessageReactionsEntity, (reaction) => reaction.message)
  messageReactions!: MessageReactionsEntity[];

  @ManyToOne(() => UsersEntity, (user) => user.messagesSent)
  @JoinColumn([{ name: 'sender_id', referencedColumnName: 'id' }])
  sender!: UsersEntity;

  @ManyToOne(() => UsersEntity, (user) => user.messagesReceived)
  @JoinColumn([{ name: 'receiver_id', referencedColumnName: 'id' }])
  receiver!: UsersEntity;
}
