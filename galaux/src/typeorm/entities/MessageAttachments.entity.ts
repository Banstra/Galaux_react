import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MessagesEntity } from './Messages.entity';

@Index('message_attachments_pkey', ['id'], { unique: true })
@Entity('message_attachments', { schema: 'public' })
export class MessageAttachmentsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'file_url', length: 255 })
  fileUrl!: string;

  @Column('character varying', {
    name: 'file_type',
    nullable: true,
    length: 50,
  })
  fileType!: string | null;

  @Column('integer', { name: 'file_size', nullable: true })
  fileSize!: number | null;

  @ManyToOne(() => MessagesEntity, (message) => message.messageAttachments)
  @JoinColumn([{ name: 'message_id', referencedColumnName: 'id' }])
  message!: MessagesEntity;
}
