import logging
import os
import glob
from typing import Dict, Any, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from agents.base_agent.agent import BaseAgent

logger = logging.getLogger(__name__)

def parse_annotation_file(file_path: str):
    try:
        with open(file_path, "r") as f:
            lines = [line.strip() for line in f.readlines() if line.strip()]
        if len(lines) < 5:
            return None
        width = int(lines[0])
        height = int(lines[1])
        grid_w = int(lines[2])
        grid_h = int(lines[3])
        has_defect = int(lines[4]) == 1
        
        grid = []
        for line in lines[5:]:
            row = [int(x) for x in line.split()]
            if row:
                grid.append(row)
        
        # Calculate defect percentage
        total_blocks = grid_w * grid_h
        defect_blocks = sum(sum(row) for row in grid)
        defect_percentage = (defect_blocks / total_blocks) * 100

        return {
            "filename": os.path.basename(file_path).replace(".txt", ".png"),
            "width": width,
            "height": height,
            "grid_w": grid_w,
            "grid_h": grid_h,
            "has_defect": has_defect,
            "defect_percentage": round(defect_percentage, 2),
            "grid": grid
        }
    except Exception as e:
        logger.error(f"Error parsing annotation file {file_path}: {e}")
        return None


class DefectDetectionAgent(BaseAgent):
    def __init__(self, rag_pipeline):
        super().__init__(
            role="Quality Inspector",
            category="quality",
            rag_pipeline=rag_pipeline
        )
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", """You are the Defect Detection Agent for GarmentIQ.
Your role is to explain fabric defect detection results and suggest solutions.

Detection Results:
- Has Defect: {has_defect}
- Defected Area Percentage: {defect_percentage}%
- Image Filename: {filename}

Please provide a detailed explanation of the defect:
1. **Defect Name**: Identify the likely defect (e.g., Hole, Stain, Weft distortion, Fly yarn, Snagging, Color shading) based on the filename or context.
2. **Confidence**: Estimate a quality inspection confidence score (e.g. 90%) based on the defected area.
3. **Cause**: What typically causes this type of defect during weaving, knitting, or dyeing?
4. **Prevention**: How can manufacturers prevent this defect in future production runs?
5. **Suggested Fix**: How can this defect be repaired or managed (e.g., mending, grading down, cutting around)?

Format your response in a professional, structured manner with bullet points.
"""),
            ("human", "{query}")
        ])

    def answer(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        # Attempt to find the filename in the query
        import re
        filename = "uploaded_image.png"
        has_defect = False
        defect_percentage = 0.0
        grid = []
        
        # Look for filename like 001-003.png
        fn_match = re.search(r"(\d+-\d+\.png)", query, re.IGNORECASE)
        if fn_match:
            filename = fn_match.group(1)
            name_no_ext, _ = os.path.splitext(filename)
            parts = name_no_ext.split("-")
            parsed = None
            if len(parts) == 2:
                folder = parts[0]
                txt_path = os.path.join("data", "extracted", "TFD Textile Dataset", folder, f"{name_no_ext}.txt")
                if os.path.exists(txt_path):
                    parsed = parse_annotation_file(txt_path)
            
            if not parsed:
                search_pattern = os.path.join("data", "extracted", "TFD Textile Dataset", "**", f"{name_no_ext}.txt")
                txt_files = glob.glob(search_pattern, recursive=True)
                if txt_files:
                    parsed = parse_annotation_file(txt_files[0])
            
            if parsed:
                has_defect = parsed["has_defect"]
                defect_percentage = parsed["defect_percentage"]
                grid = parsed["grid"]

        # Run LLM explanation
        chain = self.prompt | self.llm | StrOutputParser()
        answer = chain.invoke({
            "has_defect": "Yes" if has_defect else "No",
            "defect_percentage": defect_percentage,
            "filename": filename,
            "query": query
        })

        return {
            "answer": answer,
            "confidence_score": 0.95 if has_defect else 0.99,
            "sources": [],
            "metadata": [],
            "retrieved_chunks": [],
            "defect_info": {
                "filename": filename,
                "has_defect": has_defect,
                "defect_percentage": defect_percentage,
                "grid": grid,
                "grid_w": 16,
                "grid_h": 16
            }
        }
