import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Long>s=new ArrayList<>();for(long v:arr(d.get("bodies"))){boolean alive=true;while(alive&&v<0&&!s.isEmpty()&&s.get(s.size()-1)>0){long t=s.get(s.size()-1);if(t<-v)s.remove(s.size()-1);else{if(t==-v)s.remove(s.size()-1);alive=false;}}if(alive)s.add(v);}return s;
    }
}
