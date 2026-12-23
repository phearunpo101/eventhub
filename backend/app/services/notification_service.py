from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.user import User
from app.schemas.notification import NotificationResponse, UnreadCountResponse


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    link: str | None = None,
    commit: bool = True,
) -> Notification:
    item = Notification(
        user_id=user_id,
        title=title,
        message=message,
        link=link,
    )
    db.add(item)
    if commit:
        db.commit()
        db.refresh(item)
    return item


def list_notifications(db: Session, user: User, limit: int = 50) -> list[NotificationResponse]:
    items = db.scalars(
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(limit)
    ).all()
    return [NotificationResponse.model_validate(item) for item in items]


def get_unread_count(db: Session, user: User) -> UnreadCountResponse:
    count = (
        db.scalar(
            select(func.count(Notification.id)).where(
                Notification.user_id == user.id,
                Notification.is_read.is_(False),
            )
        )
        or 0
    )
    return UnreadCountResponse(unread_count=int(count))


def mark_read(db: Session, notification_id: int, user: User) -> NotificationResponse:
    item = db.get(Notification, notification_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    if item.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to update this notification.",
        )
    if not item.is_read:
        item.is_read = True
        db.add(item)
        db.commit()
        db.refresh(item)
    return NotificationResponse.model_validate(item)


def mark_all_read(db: Session, user: User) -> UnreadCountResponse:
    db.execute(
        update(Notification)
        .where(Notification.user_id == user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    db.commit()
    return UnreadCountResponse(unread_count=0)
