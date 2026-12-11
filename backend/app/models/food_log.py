from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime
from app.database import Base


class FoodLog(Base):
    """
    SQLAlchemy model representing a logged food scan.
    """
    __tablename__ = "food_logs"

    id = Column(Integer, primary_key=True, index=True)
    food_name = Column(String(255), nullable=False)
    image_filename = Column(String(255), nullable=True)
    calories = Column(Float, default=0.0)
    protein_g = Column(Float, default=0.0)
    carbs_g = Column(Float, default=0.0)
    fat_g = Column(Float, default=0.0)
    fiber_g = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
