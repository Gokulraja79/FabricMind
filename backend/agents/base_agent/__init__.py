def __init__(self, role, category):

    self.role = role
    self.category = category

    self.retriever = GarmentRetriever()
    self.llm = OllamaClient()
    self.memory = ConversationMemory()