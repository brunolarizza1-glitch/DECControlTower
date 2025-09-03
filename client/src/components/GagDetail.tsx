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
import { DateChip } from "@/components/DateChip";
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
  if (!gag) return null;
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
  const [pinnedNotes, setPinnedNotes] = useState([
    {
      id: '1',
      text: 'Approved blood capsule quantity: 12 units for Scene 27A',
      author: 'John Doe (Coordinator)',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      originalThreadId: 'thread-1'
    },
    {
      id: '2', 
      text: 'Safety protocol: All crew within 15ft must wear eye protection',
      author: 'Mike Johnson (Shop Key)',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
      originalThreadId: 'thread-2'
    }
  ]);
  
  const [threadMessages] = useState([
    {
      id: 'thread-1',
      message: 'Blood capsules arrived. Ready for tomorrow\'s test.',
      author: '@johndoe',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      isPinned: true
    },
    {
      id: 'thread-2',
      message: '@mikejohnson can you confirm the squib placement?',
      author: '@janesmith',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
      isPinned: true
    },
    {
      id: 'thread-3',
      message: 'Costume department needs advance notice for blood hit prep',
      author: '@sarahlee',
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
      isPinned: false
    }
  ]);
  const [packList, setPackList] = useState('');
  const [blocker, setBlocker] = useState('');
  const [testDate, setTestDate] = useState<Date | null>(gag?.testDate ? new Date(gag.testDate) : null);
  const [shootDate, setShootDate] = useState<Date | null>(gag?.shootDate ? new Date(gag.shootDate) : null);
  const [dueDate, setDueDate] = useState<Date | null>(gag?.dueDate ? new Date(gag.dueDate) : null);
  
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
  
  const togglePinMessage = (messageId: string) => {
    const message = threadMessages.find(m => m.id === messageId);
    if (!message || pinnedNotes.length >= 3) return;
    
    if (!message.isPinned) {
      // Pin the message
      const newPinnedNote = {
        id: Date.now().toString(),
        text: message.message,
        author: message.author,
        timestamp: message.timestamp,
        originalThreadId: messageId
      };
      setPinnedNotes([newPinnedNote, ...pinnedNotes].slice(0, 3));
    } else {
      // Unpin the message
      setPinnedNotes(pinnedNotes.filter(note => note.originalThreadId !== messageId));
    }
  };
  
  const removePinnedNote = (noteId: string) => {
    setPinnedNotes(pinnedNotes.filter(note => note.id !== noteId));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto">
        
        {/* Zone 1: Header */}
        <DialogHeader className="pb-4 border-b">
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-4 flex-wrap">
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
            <div className="flex items-center space-x-3 flex-wrap mt-2">
              <DateChip 
                label="Test" 
                date={testDate} 
                onDateChange={setTestDate} 
                variant="test"
              />
              <DateChip 
                label="Shoot" 
                date={shootDate} 
                onDateChange={setShootDate} 
                variant="shoot"
              />
              <DateChip 
                label="Due" 
                date={dueDate} 
                onDateChange={setDueDate} 
                variant="due"
              />
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-8 mt-8">
          
          {/* Zone 2: Checklist Gates */}
          <div>
            <h3 className="text-lg font-semibold flex items-center mb-6">
              <CheckSquare className="w-5 h-5 mr-2" />
              Checklist Gates
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {CHECKLIST_GATES.map((gate) => (
                <div key={gate.id} className="glass-card p-4 hover:bg-accent/10 transition-all duration-200">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      id={gate.id}
                      checked={checklistGates[gate.id as keyof typeof checklistGates]}
                      onCheckedChange={() => toggleGate(gate.id)}
                      data-testid={`checkbox-gate-${gate.id}`}
                      className="border-foreground-muted"
                    />
                    <div className="flex-1">
                      <label htmlFor={gate.id} className="text-sm font-medium cursor-pointer text-foreground">
                        {gate.label}
                      </label>
                      <p className="text-xs text-foreground-subtle mt-1">{gate.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Subtle divider */}
          <div className="border-t border-muted/30" />
          
          {/* Zone 3: Next Task Card (Single Prominent Button) */}
          {nextTask && (
            <div className="bg-primary/5 p-6 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-primary mb-2">Next Task</h3>
                  <p className="text-foreground mb-3">{nextTask.title}</p>
                  <Badge variant="outline" className="text-xs">
                    <User className="w-3 h-3 mr-1" />
                    {nextTask.assignee}
                  </Badge>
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
            </div>
          )}

          {/* Blocker Field (appears when status is red) */}
          {gag.status === 'red' && (
            <>
              <div className="border-t border-muted/30" />
              <div className="bg-red-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-red-800 flex items-center mb-4">
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  Blocker Details
                </h3>
                <Textarea
                  placeholder="Describe what's blocking progress..."
                  value={blocker}
                  onChange={(e) => setBlocker(e.target.value)}
                  className="border-red-200 focus:border-red-400 bg-white"
                  data-testid="textarea-blocker"
                />
              </div>
            </>
          )}

          {/* Subtle divider */}
          <div className="border-t border-muted/30" />
          
          {/* Zone 4: Tasks List */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold flex items-center">
                <CheckSquare className="w-5 h-5 mr-2" />
                Tasks
              </h3>
              <Badge variant="secondary" className="px-3 py-1">
                {tasks.filter(t => !t.completed).length} pending
              </Badge>
            </div>
            
            <div className="space-y-3">
              {tasks.map((task, index) => (
                <div key={task.id}>
                  <div className="flex items-center justify-between py-3">
                    <div className="flex items-center space-x-4">
                      <Button
                        size="sm"
                        variant={task.completed ? "default" : "outline"}
                        onClick={() => toggleTask(task.id)}
                        data-testid={`button-toggle-task-${task.id}`}
                      >
                        {task.completed ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                      </Button>
                      <div className={task.completed ? "line-through text-muted-foreground" : ""}>
                        <div className="font-medium text-sm mb-1">{task.title}</div>
                        <Badge variant="outline" className="text-xs">
                          <User className="w-3 h-3 mr-1" />
                          {task.assignee}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  {index < tasks.length - 1 && <div className="border-t border-muted/20" />}
                </div>
              ))}
              
              {/* Add Task */}
              <div className="flex space-x-2 pt-4 border-t border-muted/30">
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
            </div>
          </div>

          {/* Subtle divider */}
          <div className="border-t border-muted/30" />
          
          {/* Zone 5: Pinned Notes */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold flex items-center">
                <Pin className="w-5 h-5 mr-2" />
                Pinned Notes
              </h3>
              <Badge variant="secondary" className="px-3 py-1">
                {pinnedNotes.length}/3 pinned
              </Badge>
            </div>
            
            <div className="space-y-3">
              {pinnedNotes.map((note) => (
                <div 
                  key={note.id} 
                  className="p-4 bg-primary/5 border-l-4 border-l-primary rounded-lg"
                  data-testid={`pinned-note-${note.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Pin className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">{note.author}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Clock className="w-3 h-3 mr-1" />
                        {format(note.timestamp, 'MMM d, h:mm a')}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePinnedNote(note.id)}
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                        data-testid={`button-unpin-note-${note.id}`}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed">{note.text}</p>
                </div>
              ))}
              {pinnedNotes.length === 0 && (
                <div className="text-center text-muted-foreground py-8 bg-muted/10 rounded-lg">
                  <Pin className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No pinned notes yet</p>
                  <p className="text-xs">Pin important messages from the thread below</p>
                </div>
              )}
            </div>
          </div>

          {/* Subtle divider */}
          <div className="border-t border-muted/30" />
          
          {/* Zone 6: Thread */}
          <div>
            <h3 className="text-lg font-semibold flex items-center mb-6">
              <MessageSquare className="w-5 h-5 mr-2" />
              Thread
            </h3>
            
            <div className="space-y-4">
              {/* Thread messages */}
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {threadMessages.map((message) => (
                  <div key={message.id} className="p-3 bg-muted/20 rounded-lg group">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center space-x-2">
                        {message.isPinned && <Pin className="w-3 h-3 text-primary" />}
                        <span className="text-sm font-medium">{message.author}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-muted-foreground">
                          {format(message.timestamp, 'h:mm a')}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => togglePinMessage(message.id)}
                          className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          disabled={!message.isPinned && pinnedNotes.length >= 3}
                          data-testid={`button-pin-message-${message.id}`}
                        >
                          <Pin className={`w-3 h-3 ${message.isPinned ? 'text-primary' : 'text-muted-foreground'}`} />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm">{message.message}</p>
                  </div>
                ))}
              </div>
              
              {/* Add message */}
              <div className="flex space-x-2 pt-4 border-t border-muted/30">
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
            </div>
          </div>

          {/* Subtle divider */}
          <div className="border-t border-muted/30" />

          {/* Subtle divider */}
          <div className="border-t border-muted/30" />

          {/* Zone 7: Media Grid */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold flex items-center">
                <Camera className="w-5 h-5 mr-2" />
                Media Gallery
              </h3>
              <Button variant="outline" size="sm" data-testid="button-upload-media">
                <Upload className="w-4 h-4 mr-2" />
                Upload
              </Button>
            </div>
            
            <div>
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
              <div className="mt-8 pt-6 border-t border-muted/30">
                <h4 className="font-medium flex items-center mb-4">
                  <Package className="w-4 h-4 mr-2" />
                  Pack List
                </h4>
                <Textarea
                  placeholder="List all items needed on set..."
                  value={packList}
                  onChange={(e) => setPackList(e.target.value)}
                  rows={6}
                  className="text-sm"
                  data-testid="textarea-pack-list"
                />
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}