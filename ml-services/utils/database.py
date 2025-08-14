"""
Database utilities for ML services
"""

import psycopg2
import psycopg2.extras
import redis
import pymongo
from typing import Dict, List, Any, Optional, Union
import logging
import json
from datetime import datetime
import os

logger = logging.getLogger(__name__)

class DatabaseManager:
    """
    Database manager for ML services supporting PostgreSQL, Redis, and MongoDB
    """
    
    def __init__(self):
        self.pg_connection = None
        self.redis_client = None
        self.mongo_client = None
        self.mongo_db = None
        self.is_connected = False
    
    def connect(self):
        """Connect to all databases"""
        try:
            self._connect_postgresql()
            self._connect_redis()
            self._connect_mongodb()
            self.is_connected = True
            logger.info("Database connections established successfully")
        except Exception as e:
            logger.error(f"Failed to establish database connections: {str(e)}")
            raise
    
    def _connect_postgresql(self):
        """Connect to PostgreSQL database"""
        try:
            database_url = os.getenv('DATABASE_URL', 'postgresql://localhost:5432/ancensus')
            self.pg_connection = psycopg2.connect(
                database_url,
                cursor_factory=psycopg2.extras.RealDictCursor
            )
            self.pg_connection.autocommit = True
            logger.info("PostgreSQL connection established")
        except Exception as e:
            logger.error(f"PostgreSQL connection failed: {str(e)}")
            self.pg_connection = None
    
    def _connect_redis(self):
        """Connect to Redis cache"""
        try:
            redis_url = os.getenv('REDIS_URL', 'redis://localhost:6379')
            self.redis_client = redis.from_url(redis_url, decode_responses=True)
            # Test connection
            self.redis_client.ping()
            logger.info("Redis connection established")
        except Exception as e:
            logger.error(f"Redis connection failed: {str(e)}")
            self.redis_client = None
    
    def _connect_mongodb(self):
        """Connect to MongoDB"""
        try:
            mongodb_url = os.getenv('MONGODB_URL', 'mongodb://localhost:27017/ancensus')
            self.mongo_client = pymongo.MongoClient(mongodb_url)
            # Extract database name from URL
            db_name = mongodb_url.split('/')[-1] if '/' in mongodb_url else 'ancensus'
            self.mongo_db = self.mongo_client[db_name]
            # Test connection
            self.mongo_client.admin.command('ping')
            logger.info("MongoDB connection established")
        except Exception as e:
            logger.error(f"MongoDB connection failed: {str(e)}")
            self.mongo_client = None
            self.mongo_db = None
    
    def disconnect(self):
        """Disconnect from all databases"""
        if self.pg_connection:
            self.pg_connection.close()
            logger.info("PostgreSQL connection closed")
        
        if self.redis_client:
            self.redis_client.close()
            logger.info("Redis connection closed")
        
        if self.mongo_client:
            self.mongo_client.close()
            logger.info("MongoDB connection closed")
        
        self.is_connected = False
    
    # PostgreSQL operations
    def execute_query(self, query: str, params: Optional[tuple] = None) -> List[Dict[str, Any]]:
        """Execute PostgreSQL query and return results"""
        if not self.pg_connection:
            raise RuntimeError("PostgreSQL connection not established")
        
        try:
            with self.pg_connection.cursor() as cursor:
                cursor.execute(query, params)
                if cursor.description:
                    return cursor.fetchall()
                return []
        except Exception as e:
            logger.error(f"Query execution failed: {str(e)}")
            raise
    
    def execute_insert(self, table: str, data: Dict[str, Any]) -> int:
        """Insert data into PostgreSQL table and return ID"""
        if not self.pg_connection:
            raise RuntimeError("PostgreSQL connection not established")
        
        try:
            columns = list(data.keys())
            values = list(data.values())
            placeholders = ', '.join(['%s'] * len(values))
            
            query = f"""
                INSERT INTO {table} ({', '.join(columns)}) 
                VALUES ({placeholders}) 
                RETURNING id
            """
            
            with self.pg_connection.cursor() as cursor:
                cursor.execute(query, values)
                result = cursor.fetchone()
                return result['id'] if result else None
        except Exception as e:
            logger.error(f"Insert operation failed: {str(e)}")
            raise
    
    def execute_update(self, table: str, data: Dict[str, Any], 
                      where_clause: str, where_params: tuple) -> int:
        """Update data in PostgreSQL table and return affected rows"""
        if not self.pg_connection:
            raise RuntimeError("PostgreSQL connection not established")
        
        try:
            set_clause = ', '.join([f"{col} = %s" for col in data.keys()])
            query = f"UPDATE {table} SET {set_clause} WHERE {where_clause}"
            
            with self.pg_connection.cursor() as cursor:
                cursor.execute(query, list(data.values()) + list(where_params))
                return cursor.rowcount
        except Exception as e:
            logger.error(f"Update operation failed: {str(e)}")
            raise
    
    def get_user_data(self, user_id: int) -> Optional[Dict[str, Any]]:
        """Get user data from PostgreSQL"""
        query = "SELECT * FROM users WHERE id = %s"
        results = self.execute_query(query, (user_id,))
        return results[0] if results else None
    
    def get_family_tree_data(self, tree_id: int) -> Dict[str, Any]:
        """Get complete family tree data"""
        # Get tree info
        tree_query = "SELECT * FROM family_trees WHERE id = %s"
        tree_data = self.execute_query(tree_query, (tree_id,))
        
        if not tree_data:
            return {}
        
        # Get persons in tree
        persons_query = "SELECT * FROM persons WHERE tree_id = %s"
        persons = self.execute_query(persons_query, (tree_id,))
        
        # Get relationships
        relationships_query = """
            SELECT r.* FROM relationships r
            JOIN persons p1 ON r.person1_id = p1.id
            JOIN persons p2 ON r.person2_id = p2.id
            WHERE p1.tree_id = %s AND p2.tree_id = %s
        """
        relationships = self.execute_query(relationships_query, (tree_id, tree_id))
        
        return {
            'tree': tree_data[0],
            'persons': persons,
            'relationships': relationships
        }
    
    def get_dna_profiles(self, user_id: int) -> List[Dict[str, Any]]:
        """Get DNA profiles for user"""
        query = "SELECT * FROM dna_profiles WHERE user_id = %s"
        return self.execute_query(query, (user_id,))
    
    def save_ml_result(self, user_id: int, service_type: str, 
                      input_data: Dict[str, Any], result: Dict[str, Any]) -> int:
        """Save ML service result to database"""
        data = {
            'user_id': user_id,
            'service_type': service_type,
            'input_data': json.dumps(input_data),
            'result': json.dumps(result),
            'created_at': datetime.utcnow()
        }
        return self.execute_insert('ml_results', data)
    
    # Redis operations
    def cache_set(self, key: str, value: Any, expire: int = 3600) -> bool:
        """Set value in Redis cache"""
        if not self.redis_client:
            logger.warning("Redis not available, skipping cache set")
            return False
        
        try:
            if isinstance(value, (dict, list)):
                value = json.dumps(value)
            
            return self.redis_client.setex(key, expire, value)
        except Exception as e:
            logger.error(f"Cache set failed: {str(e)}")
            return False
    
    def cache_get(self, key: str) -> Optional[Any]:
        """Get value from Redis cache"""
        if not self.redis_client:
            return None
        
        try:
            value = self.redis_client.get(key)
            if value:
                try:
                    return json.loads(value)
                except json.JSONDecodeError:
                    return value
            return None
        except Exception as e:
            logger.error(f"Cache get failed: {str(e)}")
            return None
    
    def cache_delete(self, key: str) -> bool:
        """Delete key from Redis cache"""
        if not self.redis_client:
            return False
        
        try:
            return bool(self.redis_client.delete(key))
        except Exception as e:
            logger.error(f"Cache delete failed: {str(e)}")
            return False
    
    def cache_exists(self, key: str) -> bool:
        """Check if key exists in Redis cache"""
        if not self.redis_client:
            return False
        
        try:
            return bool(self.redis_client.exists(key))
        except Exception as e:
            logger.error(f"Cache exists check failed: {str(e)}")
            return False
    
    def get_cached_ml_result(self, cache_key: str) -> Optional[Dict[str, Any]]:
        """Get cached ML result"""
        return self.cache_get(f"ml_result:{cache_key}")
    
    def cache_ml_result(self, cache_key: str, result: Dict[str, Any], 
                       expire: int = 1800) -> bool:
        """Cache ML result for 30 minutes by default"""
        return self.cache_set(f"ml_result:{cache_key}", result, expire)
    
    # MongoDB operations
    def mongo_insert(self, collection: str, document: Dict[str, Any]) -> str:
        """Insert document into MongoDB collection"""
        if not self.mongo_db:
            raise RuntimeError("MongoDB connection not established")
        
        try:
            result = self.mongo_db[collection].insert_one(document)
            return str(result.inserted_id)
        except Exception as e:
            logger.error(f"MongoDB insert failed: {str(e)}")
            raise
    
    def mongo_find(self, collection: str, query: Dict[str, Any], 
                  limit: Optional[int] = None) -> List[Dict[str, Any]]:
        """Find documents in MongoDB collection"""
        if not self.mongo_db:
            raise RuntimeError("MongoDB connection not established")
        
        try:
            cursor = self.mongo_db[collection].find(query)
            if limit:
                cursor = cursor.limit(limit)
            
            results = []
            for doc in cursor:
                doc['_id'] = str(doc['_id'])  # Convert ObjectId to string
                results.append(doc)
            
            return results
        except Exception as e:
            logger.error(f"MongoDB find failed: {str(e)}")
            raise
    
    def mongo_update(self, collection: str, query: Dict[str, Any], 
                    update: Dict[str, Any]) -> int:
        """Update documents in MongoDB collection"""
        if not self.mongo_db:
            raise RuntimeError("MongoDB connection not established")
        
        try:
            result = self.mongo_db[collection].update_many(query, {'$set': update})
            return result.modified_count
        except Exception as e:
            logger.error(f"MongoDB update failed: {str(e)}")
            raise
    
    def save_document_analysis(self, user_id: int, document_type: str,
                             analysis_result: Dict[str, Any]) -> str:
        """Save document analysis result to MongoDB"""
        document = {
            'user_id': user_id,
            'document_type': document_type,
            'analysis_result': analysis_result,
            'created_at': datetime.utcnow(),
            'service': 'ocr_processor'
        }
        return self.mongo_insert('document_analyses', document)
    
    def save_ancestry_prediction(self, user_id: int, 
                               prediction_result: Dict[str, Any]) -> str:
        """Save ancestry prediction to MongoDB"""
        document = {
            'user_id': user_id,
            'prediction_result': prediction_result,
            'created_at': datetime.utcnow(),
            'service': 'ancestry_predictor'
        }
        return self.mongo_insert('ancestry_predictions', document)
    
    def save_dna_analysis(self, user_id: int, analysis_type: str,
                         analysis_result: Dict[str, Any]) -> str:
        """Save DNA analysis result to MongoDB"""
        document = {
            'user_id': user_id,
            'analysis_type': analysis_type,
            'analysis_result': analysis_result,
            'created_at': datetime.utcnow(),
            'service': 'dna_analyzer'
        }
        return self.mongo_insert('dna_analyses', document)
    
    def get_user_ml_history(self, user_id: int, service_type: Optional[str] = None,
                           limit: int = 50) -> List[Dict[str, Any]]:
        """Get user's ML service history from MongoDB"""
        query = {'user_id': user_id}
        if service_type:
            query['service'] = service_type
        
        collections = ['document_analyses', 'ancestry_predictions', 'dna_analyses']
        all_results = []
        
        for collection in collections:
            try:
                results = self.mongo_find(collection, query, limit)
                for result in results:
                    result['collection'] = collection
                all_results.extend(results)
            except Exception as e:
                logger.warning(f"Failed to query {collection}: {str(e)}")
        
        # Sort by created_at descending
        all_results.sort(key=lambda x: x.get('created_at', datetime.min), reverse=True)
        return all_results[:limit]
    
    # Utility methods
    def health_check(self) -> Dict[str, bool]:
        """Check health of all database connections"""
        health = {
            'postgresql': False,
            'redis': False,
            'mongodb': False
        }
        
        # Check PostgreSQL
        if self.pg_connection:
            try:
                with self.pg_connection.cursor() as cursor:
                    cursor.execute('SELECT 1')
                    health['postgresql'] = True
            except Exception as e:
                logger.error(f"PostgreSQL health check failed: {str(e)}")
        
        # Check Redis
        if self.redis_client:
            try:
                self.redis_client.ping()
                health['redis'] = True
            except Exception as e:
                logger.error(f"Redis health check failed: {str(e)}")
        
        # Check MongoDB
        if self.mongo_client:
            try:
                self.mongo_client.admin.command('ping')
                health['mongodb'] = True
            except Exception as e:
                logger.error(f"MongoDB health check failed: {str(e)}")
        
        return health
    
    def get_connection_stats(self) -> Dict[str, Any]:
        """Get database connection statistics"""
        stats = {
            'postgresql_connected': bool(self.pg_connection),
            'redis_connected': bool(self.redis_client),
            'mongodb_connected': bool(self.mongo_client),
            'overall_connected': self.is_connected
        }
        
        # Add Redis stats if available
        if self.redis_client:
            try:
                redis_info = self.redis_client.info()
                stats['redis_stats'] = {
                    'connected_clients': redis_info.get('connected_clients', 0),
                    'used_memory': redis_info.get('used_memory_human', '0B'),
                    'keyspace_hits': redis_info.get('keyspace_hits', 0),
                    'keyspace_misses': redis_info.get('keyspace_misses', 0)
                }
            except Exception as e:
                logger.warning(f"Failed to get Redis stats: {str(e)}")
        
        return stats
    
    def __enter__(self):
        """Context manager entry"""
        if not self.is_connected:
            self.connect()
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit"""
        self.disconnect()

# Global database manager instance
db_manager = DatabaseManager()

# Convenience functions
def get_db_manager() -> DatabaseManager:
    """Get the global database manager instance"""
    if not db_manager.is_connected:
        db_manager.connect()
    return db_manager

def execute_query(query: str, params: Optional[tuple] = None) -> List[Dict[str, Any]]:
    """Execute PostgreSQL query using global manager"""
    return get_db_manager().execute_query(query, params)

def cache_get(key: str) -> Optional[Any]:
    """Get value from cache using global manager"""
    return get_db_manager().cache_get(key)

def cache_set(key: str, value: Any, expire: int = 3600) -> bool:
    """Set value in cache using global manager"""
    return get_db_manager().cache_set(key, value, expire)
