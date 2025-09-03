import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusChip } from "@/components/StatusChip";
import { TrafficLight } from "@/components/TrafficLight";
import { format } from "date-fns";
import { 
  Plus, 
  Check, 
  X, 
  Pin, 
  Upload, 
  Play, 
  Image as ImageIcon,
  Calendar,
  User,
  AlertTriangle,
  MessageSquare,
  CheckSquare,
  Package,
  Camera,
  FileText,
  Clock
} from "lucide-react";
import { StatusType } from "@/lib/types";

interface GagDetailProps {
  gag: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CHECKLIST_GATES = [
  { id: 'materials', label: 'Materials', description: 'All materials sourced and available' },
  { id: 'build', label: 'Build', description: 'Construction and assembly complete' },
  { id: 'test', label: 'Test', description: 'Functionality testing passed' },
  { id: 'safety', label: 'Safety', description: 'Safety protocols verified' },
  { id: 'packed', label: 'Packed', description: 'Ready for transport to set' }
];

const RISK_COLORS = {
  L: "bg-green-100 text-green-800",
  M: "bg-yellow-100 text-yellow-800", 
  H: "bg-red-100 text-red-800",
};

const CATEGORY_COLORS = {
  blood: "bg-red-100 text-red-800",
  debris: "bg-yellow-100 text-yellow-800", 
  fire: "bg-orange-100 text-orange-800",
  water: "bg-blue-100 text-blue-800",
  mechanical: "bg-gray-100 text-gray-800",
  atmospheric: "bg-purple-100 text-purple-800",
};

export function GagDetail({ gag, open, onOpenChange }: GagDetailProps) {
  const [checklistGates, setChecklistGates] = useState({
    materials: false,
    build: false,
    test: false,
    safety: false,
    packed: false
  });
  
  const [tasks, setTasks] = useState([
    { id: '1', title: 'Order blood capsules', completed: true, assignee: 'Shop Key' },
    { id: '2', title: 'Test squib mechanism', completed: false, assignee: 'Rigging Key' },
    { id: '3', title: 'Prep costume for blood hit', completed: false, assignee: 'On-Set Key' }
  ]);
  
  const [newTask, setNewTask] = useState('');
  const [threadMessage, setThreadMessage] = useState('');
  const [decisionText, setDecisionText] = useState('');
  const [showDecisionForm, setShowDecisionForm] = useState(false);
  const [decisions, setDecisions] = useState([
    {
      id: '1',
      text: 'Approved blood capsule quantity: 12 units for Scene 27A',
      author: 'John Doe (Coordinator)',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      isPinned: true
    },
    {
      id: '2', 
      text: 'Safety protocol: All crew within 15ft must wear eye protection',
      author: 'Mike Johnson (Shop Key)',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
      isPinned: true
    }
  ]);
  const [packList, setPackList] = useState('');
  const [blocker, setBlocker] = useState('');
  
  const [mediaFiles] = useState([
    { id: '1', type: 'image', name: 'test_01.jpg', timestamp: '2024-12-15T10:30:00Z', uploader: 'John Doe' },
    { id: '2', type: 'video', name: 'rehearsal.mp4', timestamp: '2024-12-16T14:15:00Z', uploader: 'Jane Smith' },
    { id: '3', type: 'image', name: 'setup_ref.png', timestamp: '2024-12-17T09:45:00Z', uploader: 'Mike Johnson' }
  ]);

  // Get next incomplete task for prominent display
  const nextTask = tasks.find(task => !task.completed);

  const toggleGate = (gateId: string) => {
    setChecklistGates(prev => ({
      ...prev,
      [gateId]: !prev[gateId as keyof typeof prev]
    }));
  };

  const toggleTask = (taskId: string) => {
    setTasks(prev => prev.map(task => 
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
  };

  const addTask = () => {
    if (!newTask.trim()) return;
    setTasks(prev => [...prev, {
      id: Date.now().toString(),
      title: newTask,
      completed: false,
      assignee: 'Unassigned'
    }]);
    setNewTask('');
  };

  const addThreadMessage = () => {
    if (!threadMessage.trim()) return;
    // In a real app, this would add to thread messages
    setThreadMessage('');
  };
  
  const addDecision = () => {
    if (!decisionText.trim()) return;
    const newDecision = {
      id: Date.now().toString(),
      text: decisionText,
      author: 'John Doe (Coordinator)', // Would come from current user
      timestamp: new Date(),
      isPinned: true
    };
    setDecisions([newDecision, ...decisions]);
    setDecisionText('');
    setShowDecisionForm(false);
  };

  if (!gag) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto">
        
        {/* Zone 1: Header */}
        <DialogHeader className="pb-4 border-b">
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold">{gag.title}</h1>
              <Badge className={CATEGORY_COLORS[gag.category as keyof typeof CATEGORY_COLORS] || "bg-gray-100 text-gray-800"}>
                {gag.category}
              </Badge>
              <Badge className={RISK_COLORS[gag.risk as keyof typeof RISK_COLORS] || "bg-gray-100 text-gray-800"}>
                Risk: {gag.risk}
              </Badge>
              <Badge variant="secondary">
                {gag.ownerLane?.replace('_', ' ') || 'Unassigned'}
              </Badge>
              <StatusChip status={gag.status as StatusType} />
            </div>
            <div className="text-sm text-muted-foreground flex items-center">
              <Calendar className="w-4 h-4 mr-1" />
              Next: {gag.testDate ? format(new Date(gag.testDate), "MMM d") : "No date set"}
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          
          {/* Zone 2: Checklist Gates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CheckSquare className="w-5 h-5 mr-2" />
                Checklist Gates
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {CHECKLIST_GATES.map((gate) => (
                  <div key={gate.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                    <Checkbox
                      id={gate.id}
                      checked={checklistGates[gate.id as keyof typeof checklistGates]}
                      onCheckedChange={() => toggleGate(gate.id)}
                      data-testid={`checkbox-gate-${gate.id}`}
                    />
                    <div className="flex-1">
                      <label htmlFor={gate.id} className="text-sm font-medium cursor-pointer">
                        {gate.label}
                      </label>
                      <p className="text-xs text-muted-foreground">{gate.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Zone 3: Next Task Card (Single Prominent Button) */}
          {nextTask && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-primary">Next Task</h3>
                    <p className="text-muted-foreground mb-2">{nextTask.title}</p>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <User className="w-3 h-3 mr-1" />
                      {nextTask.assignee}
                    </div>
                  </div>
                  <Button 
                    size="lg" 
                    onClick={() => toggleTask(nextTask.id)}
                    className="h-14 px-8"
                    data-testid="button-complete-next-task"
                  >
                    <Check className="w-5 h-5 mr-2" />
                    Mark Complete
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Blocker Field (appears when status is red) */}
          {gag.status === 'red' && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-red-800 flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  Blocker Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Describe what's blocking progress..."
                  value={blocker}
                  onChange={(e) => setBlocker(e.target.value)}
                  className="border-red-200 focus:border-red-400"
                  data-testid="textarea-blocker"
                />
              </CardContent>
            </Card>
          )}

          {/* Zone 4: Tasks List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center">
                    <CheckSquare className="w-5 h-5 mr-2" />
                    Tasks
                  </span>
                  <Badge variant="outline">{tasks.filter(t => !t.completed).length} pending</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {tasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between p-2 rounded-lg border">
                    <div className="flex items-center space-x-3">
                      <Button
                        size="sm"
                        variant={task.completed ? "default" : "outline"}
                        onClick={() => toggleTask(task.id)}
                        data-testid={`button-toggle-task-${task.id}`}
                      >
                        {task.completed ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                      </Button>
                      <div className={task.completed ? "line-through text-muted-foreground" : ""}>
                        <div className="font-medium text-sm">{task.title}</div>
                        <div className="text-xs text-muted-foreground flex items-center">
                          <User className="w-3 h-3 mr-1" />
                          {task.assignee}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {/* Add Task */}
                <div className="flex space-x-2 pt-2 border-t">
                  <Input
                    placeholder="Add new task..."
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addTask()}
                    data-testid="input-new-task"
                  />
                  <Button onClick={addTask} size="sm" data-testid="button-add-task">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

          {/* Zone 5: Thread & Pinned */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center">
                    <MessageSquare className="w-5 h-5 mr-2" />
                    Thread
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Sample thread messages */}
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  <div className="p-3 bg-muted/20 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">@johndoe</span>
                      <span className="text-xs text-muted-foreground">2h ago</span>
                    </div>
                    <p className="text-sm">Blood capsules arrived. Ready for tomorrow's test.</p>
                  </div>
                  <div className="p-3 bg-muted/20 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">@janesmith</span>
                      <span className="text-xs text-muted-foreground">4h ago</span>
                    </div>
                    <p className="text-sm">@mikejohnson can you confirm the squib placement?</p>
                  </div>
                </div>
                
                {/* Add message */}
                <div className="flex space-x-2 pt-2 border-t">
                  <Input
                    placeholder="Type @ to mention someone..."
                    value={threadMessage}
                    onChange={(e) => setThreadMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addThreadMessage()}
                    data-testid="input-thread-message"
                  />
                  <Button onClick={addThreadMessage} size="sm" data-testid="button-send-message">
                    Send
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Pin className="w-5 h-5 mr-2" />
                    Pinned & Decisions
                  </span>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowDecisionForm(!showDecisionForm)}
                    data-testid="button-add-decision"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {showDecisionForm && (
                  <div className="p-4 bg-muted/20 rounded-lg border-2 border-dashed">
                    <Textarea 
                      placeholder="Record an important decision or ruling about this gag..."
                      value={decisionText}
                      onChange={(e) => setDecisionText(e.target.value)}
                      className="min-h-[80px] mb-3"
                      data-testid="textarea-decision"
                    />
                    <div className="flex justify-end space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => {setShowDecisionForm(false); setDecisionText('');}}
                      >
                        Cancel
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={addDecision}
                        disabled={!decisionText.trim()}
                        data-testid="button-save-decision"
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                )}
                
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  {decisions.map((decision) => (
                    <div 
                      key={decision.id} 
                      className="p-3 bg-primary/5 border-l-4 border-l-primary rounded-lg"
                      data-testid={`decision-${decision.id}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <Pin className="w-4 h-4 text-primary" />
                          <span className="text-sm font-medium">{decision.author}</span>
                        </div>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Clock className="w-3 h-3 mr-1" />
                          {format(decision.timestamp, 'MMM d, h:mm a')}
                        </div>
                      </div>
                      <p className="text-sm leading-relaxed">{decision.text}</p>
                    </div>
                  ))}
                  {decisions.length === 0 && (
                    <div className="text-center text-muted-foreground py-6">
                      <Pin className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No pinned items yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Zone 6: Media Grid */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center">
                  <Camera className="w-5 h-5 mr-2" />
                  Media Gallery
                </span>
                <Button variant="outline" size="sm" data-testid="button-upload-media">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {mediaFiles.map((file) => (
                  <div key={file.id} className="relative group">
                    <div className="aspect-square bg-muted rounded-lg flex items-center justify-center border-2 border-dashed hover:border-primary/50 transition-colors">
                      {file.type === 'video' ? (
                        <Play className="w-8 h-8 text-muted-foreground" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="mt-2">
                      <p className="text-xs font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{file.uploader}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(file.timestamp), "MMM d, HH:mm")}
                      </p>
                    </div>
                  </div>
                ))}
                
                {/* Upload placeholder */}
                <div className="aspect-square bg-muted/50 rounded-lg flex items-center justify-center border-2 border-dashed cursor-pointer hover:bg-muted/70 transition-colors"
                     data-testid="div-upload-placeholder">
                  <div className="text-center">
                    <Upload className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                    <p className="text-xs text-muted-foreground">Upload</p>
                  </div>
                </div>
              </div>
              
              {/* Pack List */}
              <div className="mt-6 pt-6 border-t">
                <div className="flex items-center mb-3">
                  <Package className="w-4 h-4 mr-2" />
                  <span className="font-medium text-sm">Pack List</span>
                </div>
                <Textarea
                  placeholder="List all items needed on set..."
                  value={packList}
                  onChange={(e) => setPackList(e.target.value)}
                  rows={6}
                  className="text-sm"
                  data-testid="textarea-pack-list"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}